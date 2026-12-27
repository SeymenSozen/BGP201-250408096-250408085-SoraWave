import React, { useEffect, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Empty, Header } from '../components/common';
import EventCard from '../components/EventCard';
import { socialStyles as x } from '../components/socialStyles';
import { useSocial } from '../context/SocialContext';
import { Nav } from '../navigation/types';
import { logout } from '../services/auth';
import { getUsername } from '../services/bands';
import { MusicianCard, subscribeMusicianCard } from '../services/musicians';
import { bandStyles as s } from './bandStyles';

export default function ProfileScreen({
  nav,
  onBrowseEvents,
}: {
  nav: Nav;
  onBrowseEvents: () => void;
}) {
  const { profile, events, going, followed } = useSocial();
  const isMusician = profile.role === 'musician';
  const [card, setCard] = useState<MusicianCard | null>(null);

  useEffect(() => {
    if (!isMusician) {
      return;
    }
    return subscribeMusicianCard(profile.uid, setCard, e =>
      console.warn('Müzisyen kartı alınamadı:', e.message),
    );
  }, [isMusician, profile.uid]);

  const myEvents = events.filter(e => going.has(e.id));

  return (
    <View style={x.root}>
      <Header
        title={`@${getUsername(profile)}`}
        right={
          <TouchableOpacity style={s.logoutPill} onPress={logout}>
            <Text style={s.logoutPillText}>Çıkış yap</Text>
          </TouchableOpacity>
        }
      />
      <ScrollView contentContainerStyle={s.scrollContent}>
        <Text style={s.cardSub}>
          {isMusician ? 'Müzisyen' : 'Dinleyici'} hesabı • {followed.size} grubu
          takip ediyorsun
        </Text>

        {isMusician && (
          <>
            <View style={s.sectionHeader}>
              <Text style={s.sectionTitle}>Müzisyen kartın</Text>
            </View>
            <TouchableOpacity
              style={s.card}
              onPress={() => nav.push({ name: 'editMusician' })}>
              <Text style={s.cardTitle}>
                {card
                  ? [card.instrument, card.city].filter(Boolean).join(' • ')
                  : 'Kartını oluştur'}
              </Text>
              <Text style={s.cardSub}>
                {card
                  ? card.lookingForBand
                    ? 'Grup arıyor olarak görünüyorsun'
                    : 'Şu an grup aramıyorsun'
                  : 'Grup arayan müzisyenler listesinde yer al.'}
              </Text>
              <Text style={[s.manageActionText, s.mt12]}>
                {card ? 'Düzenle ›' : 'Oluştur ›'}
              </Text>
            </TouchableOpacity>
          </>
        )}

        <View style={s.sectionHeader}>
          <Text style={s.sectionTitle}>Gideceğin konserler</Text>
        </View>
        {myEvents.length === 0 ? (
          <Empty
            emoji="🎟️"
            title="Henüz bir konser seçmedin"
            action="Konserlere bak"
            onAction={onBrowseEvents}
          />
        ) : (
          myEvents.map(e => (
            <EventCard
              key={e.id}
              event={e}
              going
              onPress={() => nav.push({ name: 'event', eventId: e.id })}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}
