import React, { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Avatar,
  Chip,
  ChipRow,
  Empty,
  Header,
  Loading,
} from '../components/common';
import { socialStyles as x } from '../components/socialStyles';
import { withEmoji } from '../constants/music';
import { useSocial } from '../context/SocialContext';
import { Nav } from '../navigation/types';
import {
  Band,
  inviteMusicianToBand,
  subscribeAllBands,
} from '../services/bands';
import { describeError } from '../services/errors';
import { MusicianCard, subscribeMusicians } from '../services/musicians';
import { foldTurkish } from '../utils/text';
import { bandStyles as s } from './bandStyles';

export default function DiscoverScreen({ nav }: { nav: Nav }) {
  const { profile, myBands, followed, toggleFollow } = useSocial();
  const isMusician = profile.role === 'musician';
  const [tab, setTab] = useState<'bands' | 'musicians'>('bands');
  const [search, setSearch] = useState('');
  const [bands, setBands] = useState<Band[] | null>(null);
  const [musicians, setMusicians] = useState<MusicianCard[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [inviting, setInviting] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setError(null);
    const onError = (e: Error) => setError(describeError(e));
    return tab === 'bands'
      ? subscribeAllBands(setBands, onError)
      : subscribeMusicians(setMusicians, onError);
  }, [tab]);

  const ownedBands = myBands.filter(b => b.ownerId === profile.uid);
  const q = foldTurkish(search.trim());
  const matches = (...values: string[]) =>
    !q || values.some(v => foldTurkish(v || '').includes(q));

  const invite = async (musician: MusicianCard, band: Band) => {
    setSending(true);
    try {
      await inviteMusicianToBand(
        profile,
        band,
        musician.username,
        musician.instrument,
      );
      setInviting(null);
      Alert.alert(
        'Davet gönderildi',
        `@${musician.username}, ${band.name} grubuna davet edildi.`,
      );
    } catch (e) {
      Alert.alert('Davet gönderilemedi', describeError(e));
    } finally {
      setSending(false);
    }
  };

  const bandList = (bands ?? []).filter(b => matches(b.name, b.genre, b.city));
  const musicianList = (musicians ?? []).filter(
    m => m.uid !== profile.uid && matches(m.username, m.instrument, m.city),
  );
  const loaded = tab === 'bands' ? bands : musicians;
  const count = tab === 'bands' ? bandList.length : musicianList.length;

  let state = null;
  if (error) {
    state = <Empty title="Liste yüklenemedi" desc={error} />;
  } else if (!loaded) {
    state = <Loading />;
  } else if (count === 0) {
    state = (
      <Empty
        emoji={q ? '🔎' : tab === 'bands' ? '🎸' : '🎤'}
        title={
          q
            ? 'Sonuç bulunamadı'
            : tab === 'bands'
            ? 'Henüz grup yok'
            : 'Henüz müzisyen kartı yok'
        }
        desc={
          q
            ? undefined
            : tab === 'bands'
            ? 'Kurulan gruplar burada listelenir.'
            : 'Profilinden kendi kartını oluştur, gruplar seni bulsun.'
        }
      />
    );
  }

  return (
    <View style={x.root}>
      <Header title="Keşfet" />
      <View style={x.searchWrap}>
        <TextInput
          style={s.input}
          placeholder={
            tab === 'bands'
              ? 'Grup, tür veya şehir ara'
              : 'Müzisyen, enstrüman veya şehir ara'
          }
          placeholderTextColor="#888888"
          value={search}
          onChangeText={setSearch}
        />
      </View>
      {isMusician && (
        <ChipRow>
          <Chip
            label="Gruplar"
            active={tab === 'bands'}
            onPress={() => setTab('bands')}
          />
          <Chip
            label="Müzisyenler"
            active={tab === 'musicians'}
            onPress={() => setTab('musicians')}
          />
        </ChipRow>
      )}
      <ScrollView
        contentContainerStyle={[x.listPad, s.mt12]}
        keyboardShouldPersistTaps="handled">
        {state}
        {!state &&
          tab === 'bands' &&
          bandList.map(band => {
            const isFollowing = followed.has(band.id);
            return (
              <TouchableOpacity
                key={band.id}
                style={s.memberRow}
                onPress={() => nav.push({ name: 'band', bandId: band.id })}>
                <Avatar name={band.name} photo={band.photo} />
                <View style={s.memberInfo}>
                  <Text style={s.memberName}>{band.name}</Text>
                  <Text style={s.memberInstrument}>
                    {[band.genre, band.city, `${band.followerCount ?? 0} takipçi`]
                      .filter(Boolean)
                      .join(' • ')}
                  </Text>
                </View>
                {!band.memberIds.includes(profile.uid) && (
                  <TouchableOpacity
                    style={isFollowing ? s.smallDarkBtn : s.smallWhiteBtn}
                    onPress={() => toggleFollow(band.id)}>
                    <Text
                      style={
                        isFollowing ? s.smallDarkBtnText : s.smallWhiteBtnText
                      }>
                      {isFollowing ? 'Takiptesin' : 'Takip et'}
                    </Text>
                  </TouchableOpacity>
                )}
              </TouchableOpacity>
            );
          })}
        {!state &&
          tab === 'musicians' &&
          musicianList.map(m => (
            <View key={m.uid} style={s.card}>
              <View style={s.cardHeaderRow}>
                <View style={s.flex1}>
                  <Text style={s.cardTitle}>@{m.username}</Text>
                  <Text style={s.cardSub}>
                    {[withEmoji(m.instrument), m.city].filter(Boolean).join(' • ')}
                  </Text>
                </View>
                {m.lookingForBand && (
                  <View style={[s.badge, s.badgeAccent]}>
                    <Text style={[s.badgeText, s.badgeAccentText]}>
                      Grup arıyor
                    </Text>
                  </View>
                )}
              </View>
              {m.bio ? <Text style={s.cardBio}>{m.bio}</Text> : null}
              {ownedBands.length > 0 &&
                (inviting === m.uid ? (
                  <>
                    <Text style={s.chipGroupLabel}>Hangi gruba?</Text>
                    <View style={s.chipWrap}>
                      {ownedBands.map(b => (
                        <Chip
                          key={b.id}
                          label={b.name}
                          active={false}
                          onPress={() => !sending && invite(m, b)}
                        />
                      ))}
                      <TouchableOpacity
                        style={x.action}
                        onPress={() => setInviting(null)}>
                        <Text style={x.actionText}>Vazgeç</Text>
                      </TouchableOpacity>
                    </View>
                  </>
                ) : (
                  <TouchableOpacity
                    style={[s.smallDarkBtn, s.mt14]}
                    onPress={() => setInviting(m.uid)}>
                    <Text style={s.smallDarkBtnText}>Gruba davet et</Text>
                  </TouchableOpacity>
                ))}
            </View>
          ))}
      </ScrollView>
    </View>
  );
}
