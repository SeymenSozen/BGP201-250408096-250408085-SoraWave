import React, { useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  ScrollView,
  Share,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Empty, Header, Loading, Photo } from '../components/common';
import SampleList from '../components/SampleList';
import { socialStyles as x } from '../components/socialStyles';
import { useSocial } from '../context/SocialContext';
import { Nav } from '../navigation/types';
import { describeError } from '../services/errors';
import {
  Attendee,
  ConcertEvent,
  isPast,
  setEventCancelled,
  subscribeAttendees,
  subscribeEvent,
} from '../services/events';
import { formatEventDate } from '../utils/date';
import { formatPrice } from '../utils/text';
import { bandStyles as s } from './bandStyles';

export default function EventDetailScreen({
  eventId,
  justCreated = false,
  nav,
}: {
  eventId: string;
  /** Konser az önce eklendi: yalnızca özet ve paylaşma gösterilir. */
  justCreated?: boolean;
  nav: Nav;
}) {
  const { myBands, going, toggleGoing } = useSocial();
  const [event, setEvent] = useState<ConcertEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attendees, setAttendees] = useState<Attendee[]>([]);

  useEffect(() => {
    const onError = (e: Error) => {
      setError(describeError(e));
      setLoading(false);
    };
    const unsubs = [
      subscribeEvent(
        eventId,
        e => {
          setEvent(e);
          setLoading(false);
        },
        onError,
      ),
      subscribeAttendees(eventId, setAttendees, onError),
    ];
    return () => unsubs.forEach(unsub => unsub());
  }, [eventId]);

  if (loading || !event) {
    return (
      <View style={x.root}>
        <Header title="Konser" onBack={nav.pop} />
        <View style={x.statePad}>
          {loading ? (
            <Loading />
          ) : (
            <Empty title="Konser bulunamadı" desc={error ?? undefined} />
          )}
        </View>
      </View>
    );
  }

  const isGoing = going.has(event.id);
  const isMember = myBands.some(b => b.id === event.bandId);
  const past = isPast(event);
  const hidden = event.goingCount - attendees.length;

  const open = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Açılamadı', 'Bu bağlantı cihazında açılamadı.');
    }
  };

  const openMap = () =>
    open(
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        [event.venue, event.address, event.city].filter(Boolean).join(', '),
      )}`,
    );

  const share = () =>
    Share.share({
      message: [
        `🎶 ${event.title}`,
        `${event.bandName} sahnede`,
        `📅 ${formatEventDate(event.startsAt)}`,
        `📍 ${event.venue}, ${event.city}`,
        event.price ? `🎟️ ${formatPrice(event.price)}` : '',
        event.ticketUrl,
      ]
        .filter(Boolean)
        .join('\n'),
    }).catch(() => {});

  const toggleCancelled = () => {
    const next = !event.cancelled;
    Alert.alert(
      next ? 'Konseri iptal et' : 'Konseri yeniden aç',
      next
        ? 'Konser "İptal edildi" olarak görünecek. Bunu sonra geri alabilirsin.'
        : 'Konser yeniden aktif görünecek.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: next ? 'Konseri iptal et' : 'Yeniden aç',
          style: next ? 'destructive' : 'default',
          onPress: () =>
            setEventCancelled(event.id, next).catch(e =>
              Alert.alert('İşlem başarısız', describeError(e)),
            ),
        },
      ],
    );
  };

  return (
    <View style={x.root}>
      <Header
        title={justCreated ? 'Konserin yayında 🎉' : 'Konser'}
        onBack={nav.pop}
        right={
          isMember ? null : (
            <TouchableOpacity style={s.smallDarkBtn} onPress={share}>
              <Text style={s.smallDarkBtnText}>Paylaş</Text>
            </TouchableOpacity>
          )
        }
      />
      <ScrollView contentContainerStyle={s.scrollContent}>
        {event.image ? (
          <View style={x.roundedImage}>
            <Photo uri={event.image} label={`${event.title} afişi`} />
          </View>
        ) : null}
        <Text style={x.bigTitle}>{event.title}</Text>
        <TouchableOpacity
          onPress={() => nav.push({ name: 'band', bandId: event.bandId })}>
          <Text style={x.linkText}>{event.bandName}</Text>
        </TouchableOpacity>

        {event.cancelled ? (
          <Text style={[x.cancelledText, s.mt20]}>Bu konser iptal edildi.</Text>
        ) : past ? (
          <Text style={[s.cardSub, s.mt20]}>Bu konser sona erdi.</Text>
        ) : isMember && !isGoing ? (
          <TouchableOpacity style={s.primaryButton} onPress={share}>
            <Text style={s.primaryButtonText}>Konseri paylaş</Text>
          </TouchableOpacity>
        ) : (
          <>
            <TouchableOpacity
              style={[s.primaryButton, isGoing && x.goingButton]}
              accessibilityState={{ selected: isGoing }}
              onPress={() => toggleGoing(event.id)}>
              <Text style={[s.primaryButtonText, isGoing && x.goingButtonText]}>
                {isGoing ? 'Gidiyorsun ✓' : 'Katıl 🎟️'}
              </Text>
            </TouchableOpacity>
            <Text style={x.hint}>
              {isGoing
                ? 'Vazgeçmek için tekrar dokun. Adın katılanlar listesinde görünüyor.'
                : 'Katılırsan kullanıcı adın aşağıdaki listede herkese görünür.'}
            </Text>
          </>
        )}

        {!isMember && (
          <SampleList bandId={event.bandId} title="Gitmeden önce dinle" />
        )}

        <View style={[x.factRow, s.mt10]}>
          <Text style={x.factLabel}>Tarih</Text>
          <Text style={x.factValue}>{formatEventDate(event.startsAt)}</Text>
        </View>
        <View style={x.factRow}>
          <Text style={x.factLabel}>Mekan</Text>
          <Text style={x.factValue}>
            {event.venue}, {event.city}
          </Text>
          {event.address ? <Text style={s.cardSub}>{event.address}</Text> : null}
          <TouchableOpacity hitSlop={10} onPress={openMap}>
            <Text style={x.linkText}>Haritada aç</Text>
          </TouchableOpacity>
        </View>
        <View style={x.factRow}>
          <Text style={x.factLabel}>Giriş</Text>
          <Text style={x.factValue}>{formatPrice(event.price)}</Text>
          {event.ticketUrl && !event.cancelled && !past ? (
            <TouchableOpacity hitSlop={10} onPress={() => open(event.ticketUrl)}>
              <Text style={x.linkText}>Bilet al</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {event.description ? (
          <Text style={x.body}>{event.description}</Text>
        ) : null}

        {justCreated ? (
          <TouchableOpacity
            style={[s.smallDarkBtn, x.secondaryBtn, s.mt20]}
            onPress={nav.pop}>
            <Text style={s.smallDarkBtnText}>Tamam</Text>
          </TouchableOpacity>
        ) : (
          <>
            <View style={s.sectionHeader}>
              <Text style={s.sectionTitle}>Kimler gidiyor</Text>
              <Text style={s.sectionMeta}>{event.goingCount} kişi</Text>
            </View>
            <Text style={x.names}>
              {attendees.length
                ? attendees.map(a => `@${a.username}`).join('  ') +
                  (hidden > 0 ? `  ve ${hidden} kişi daha` : '')
                : 'Henüz kimse katılmadı.'}
            </Text>
          </>
        )}

        {isMember && !justCreated && !past && (
          <>
            {!event.cancelled && (
              <TouchableOpacity
                style={[s.smallDarkBtn, x.secondaryBtn, s.mt20]}
                onPress={() =>
                  nav.push({
                    name: 'createPost',
                    bandId: event.bandId,
                    eventId: event.id,
                  })
                }>
                <Text style={s.smallDarkBtnText}>Bu konser için gönderi paylaş</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={s.dangerBtn} onPress={toggleCancelled}>
              <Text style={s.dangerBtnText}>
                {event.cancelled ? 'Konseri yeniden aç' : 'Konseri iptal et'}
              </Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </View>
  );
}
