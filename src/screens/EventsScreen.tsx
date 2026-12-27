import React, { useMemo, useState } from 'react';
import {
  SectionList,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Chip, ChipRow, Empty, Header, Loading } from '../components/common';
import EventCard from '../components/EventCard';
import { socialStyles as x } from '../components/socialStyles';
import { useSocial } from '../context/SocialContext';
import { useNearby } from '../hooks/useNearby';
import { Nav } from '../navigation/types';
import { ConcertEvent } from '../services/events';
import { isWithinWeek } from '../utils/date';
import { groupByDistance, nearestCity, Placed } from '../utils/geo';
import { foldTurkish } from '../utils/text';
import { bandStyles as s } from './bandStyles';

type Filter = 'all' | 'week' | 'followed' | 'going';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'Tümü' },
  { key: 'week', label: '7 gün içinde' },
  { key: 'followed', label: 'Takip ettiklerin' },
  { key: 'going', label: 'Gideceklerin' },
];

export default function EventsScreen({ nav }: { nav: Nav }) {
  const { profile, events, eventsLoaded, eventsError, followed, going } =
    useSocial();
  const nearby = useNearby();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [city, setCity] = useState<string | null>(null);

  // "istanbul" ve "İstanbul" tek şehir sayılır.
  const cities = useMemo(() => {
    const map = new Map<string, string>();
    events.forEach(e => {
      const key = foldTurkish(e.city);
      if (!map.has(key)) {
        map.set(key, e.city);
      }
    });
    return [...map].sort((a, b) => a[0].localeCompare(b[0]));
  }, [events]);

  const list = useMemo(() => {
    const q = foldTurkish(search.trim());
    return events.filter(
      e =>
        (filter !== 'week' || isWithinWeek(e.startsAt)) &&
        (filter !== 'followed' || followed.has(e.bandId)) &&
        (filter !== 'going' || going.has(e.id)) &&
        (!city || foldTurkish(e.city) === city) &&
        (!q ||
          [e.title, e.bandName, e.venue, e.city, e.genre].some(v =>
            foldTurkish(v).includes(q),
          )),
    );
  }, [events, search, filter, city, followed, going]);

  const sections = useMemo(() => {
    const result: { title: string; data: Placed<ConcertEvent>[] }[] = [];
    if (!nearby.coords) {
      if (list.length) {
        result.push({
          title: '',
          data: list.map(item => ({ item, km: null })),
        });
      }
      return result;
    }
    const { near, far } = groupByDistance(list, nearby.coords);
    if (near.length) {
      result.push({ title: 'Yakınındaki konserler', data: near });
    }
    if (far.length) {
      result.push({ title: 'Diğer şehirler', data: far });
    }
    return result;
  }, [list, nearby.coords]);

  const place = useMemo(
    () => (nearby.coords ? nearestCity(nearby.coords) : null),
    [nearby.coords],
  );

  const filtered = !!search.trim() || filter !== 'all' || !!city;

  let empty;
  if (eventsError) {
    empty = <Empty title="Konserler yüklenemedi" desc={eventsError} />;
  } else if (!eventsLoaded) {
    empty = <Loading />;
  } else if (filtered) {
    empty = (
      <Empty
        emoji="🔎"
        title="Bu aramaya uyan konser yok"
        action="Süzgeçleri temizle"
        onAction={() => {
          setSearch('');
          setFilter('all');
          setCity(null);
        }}
      />
    );
  } else {
    empty = (
      <Empty
        emoji="🎫"
        title="Yaklaşan konser yok"
        desc={
          profile.role === 'musician'
            ? 'Grubunun ilk konserini duyur.'
            : 'Gruplar konser duyurduğunda burada göreceksin.'
        }
      />
    );
  }

  return (
    <View style={x.root}>
      <Header
        title="Konserler"
        right={
          profile.role === 'musician' ? (
            <TouchableOpacity
              style={s.smallWhiteBtn}
              onPress={() => nav.push({ name: 'createEvent' })}>
              <Text style={s.smallWhiteBtnText}>Konser ekle</Text>
            </TouchableOpacity>
          ) : null
        }
      />
      <View style={x.searchWrap}>
        <TextInput
          style={s.input}
          placeholder="Grup, mekan veya tür ara"
          placeholderTextColor="#888888"
          value={search}
          onChangeText={setSearch}
        />
      </View>
      <ChipRow>
        {FILTERS.map(f => (
          <Chip
            key={f.key}
            label={f.label}
            active={filter === f.key}
            onPress={() => setFilter(f.key)}
          />
        ))}
      </ChipRow>
      {cities.length > 1 && (
        <ChipRow>
          <Chip
            label="Tüm şehirler"
            active={!city}
            onPress={() => setCity(null)}
          />
          {cities.map(([key, label]) => (
            <Chip
              key={key}
              label={label}
              active={city === key}
              onPress={() => setCity(key)}
            />
          ))}
        </ChipRow>
      )}
      <SectionList
        sections={sections}
        keyExtractor={({ item }) => item.id}
        contentContainerStyle={x.listPad}
        keyboardShouldPersistTaps="handled"
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          !nearby.supported ? undefined : place ? (
            // Türkiye dışındaki bir konumda en yakın il yanıltıcı olur.
            <Text style={x.hint}>
              {place.km <= 150
                ? `${place.name} çevresindesin. `
                : 'Türkiye dışında görünüyorsun. '}
              Uzaklıklar şehir merkezine göre yaklaşıktır.
            </Text>
          ) : (
            <View style={x.nearbyRow}>
              <View style={s.flex1}>
                <Text style={s.memberName}>Sana yakın konserler</Text>
                <Text style={s.memberInstrument}>
                  Yaklaşık konumun yalnızca telefonunda kullanılır.
                </Text>
              </View>
              <TouchableOpacity
                style={s.smallWhiteBtn}
                disabled={nearby.loading}
                onPress={nearby.enable}>
                <Text style={s.smallWhiteBtnText}>
                  {nearby.loading ? 'Aranıyor...' : 'Konumu kullan'}
                </Text>
              </TouchableOpacity>
            </View>
          )
        }
        renderSectionHeader={({ section }) =>
          section.title ? (
            <View style={s.sectionHeader}>
              <Text style={s.sectionTitle}>{section.title}</Text>
            </View>
          ) : null
        }
        renderItem={({ item: { item, km } }) => (
          <EventCard
            event={item}
            km={km}
            going={going.has(item.id)}
            onPress={() => nav.push({ name: 'event', eventId: item.id })}
          />
        )}
        ListEmptyComponent={empty}
      />
    </View>
  );
}
