import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { bandStyles as s } from '../screens/bandStyles';
import { ConcertEvent } from '../services/events';
import { formatTime, shortMonth } from '../utils/date';
import { formatPrice } from '../utils/text';
import { socialStyles as x } from './socialStyles';

export default function EventCard({
  event,
  going,
  km,
  onPress,
}: {
  event: ConcertEvent;
  going: boolean;
  /** İl merkezine yaklaşık uzaklık; bilinmiyorsa boş. */
  km?: number | null;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={x.eventCard} activeOpacity={0.8} onPress={onPress}>
      <View style={x.eventRow}>
        <View style={x.dateBlock}>
          <Text style={x.dateDay}>{new Date(event.startsAt).getDate()}</Text>
          <Text style={x.dateMonth}>{shortMonth(event.startsAt)}</Text>
          <Text style={x.dateTime}>{formatTime(event.startsAt)}</Text>
        </View>
        <View style={s.flex1}>
          <Text style={s.cardTitle} numberOfLines={2}>
            {event.title}
          </Text>
          <Text style={x.eventBand}>
            {event.bandName} • {event.genre}
          </Text>
          <Text style={x.eventPlace}>
            {event.venue}, {event.city}
          </Text>
          {km ? <Text style={x.eventMeta}>📍 yaklaşık {km} km</Text> : null}
          {event.cancelled ? (
            <Text style={[x.cancelledText, s.mt10]}>İptal edildi</Text>
          ) : (
            <Text style={x.eventMeta}>
              {formatPrice(event.price)}
              {event.goingCount > 0 ? ` • ${event.goingCount} kişi gidiyor` : ''}
              {going ? <Text style={x.goingText}> • Gidiyorsun</Text> : null}
            </Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}
