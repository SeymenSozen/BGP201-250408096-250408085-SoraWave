import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Avatar, Empty, Header, Loading } from '../components/common';
import EventCard from '../components/EventCard';
import PostCard from '../components/PostCard';
import SampleList from '../components/SampleList';
import { socialStyles as x } from '../components/socialStyles';
import { withEmoji } from '../constants/music';
import { useSocial } from '../context/SocialContext';
import { Nav } from '../navigation/types';
import { Band, setBandPhoto, subscribeBand } from '../services/bands';
import { describeError } from '../services/errors';
import { ConcertEvent, isPast, subscribeBandEvents } from '../services/events';
import { pickAvatar } from '../services/images';
import { Post, subscribePostsOfBands } from '../services/posts';
import { bandStyles as s } from './bandStyles';

/** Grubun herkese açık sayfası. */
export default function BandProfileScreen({
  bandId,
  nav,
}: {
  bandId: string;
  nav: Nav;
}) {
  const { profile, followed, going, toggleFollow } = useSocial();
  const [band, setBand] = useState<Band | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [events, setEvents] = useState<ConcertEvent[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [savingPhoto, setSavingPhoto] = useState(false);

  useEffect(() => {
    const onError = (e: Error) => {
      setError(describeError(e));
      setLoading(false);
    };
    const unsubs = [
      subscribeBand(
        bandId,
        b => {
          setBand(b);
          setLoading(false);
        },
        onError,
      ),
      subscribeBandEvents(bandId, setEvents, onError),
      subscribePostsOfBands([bandId], setPosts, onError),
    ];
    return () => unsubs.forEach(unsub => unsub());
  }, [bandId]);

  if (loading || !band) {
    return (
      <View style={x.root}>
        <Header title="Grup" onBack={nav.pop} />
        <View style={x.statePad}>
          {loading ? (
            <Loading />
          ) : (
            <Empty title="Grup bulunamadı" desc={error ?? undefined} />
          )}
        </View>
      </View>
    );
  }

  const isMember = band.memberIds.includes(profile.uid);
  const isOwner = band.ownerId === profile.uid;
  const isFollowing = followed.has(band.id);
  const upcoming = events.filter(e => !isPast(e));
  const pastCount = events.filter(e => isPast(e) && !e.cancelled).length;

  const savePhoto = async (remove: boolean) => {
    setSavingPhoto(true);
    try {
      const photo = remove ? null : await pickAvatar();
      if (photo || remove) {
        await setBandPhoto(band.id, photo);
      }
    } catch (e) {
      Alert.alert('Fotoğraf kaydedilemedi', describeError(e));
    } finally {
      setSavingPhoto(false);
    }
  };

  const editPhoto = () => {
    if (!band.photo) {
      savePhoto(false);
      return;
    }
    Alert.alert('Profil fotoğrafı', undefined, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Kaldır', style: 'destructive', onPress: () => savePhoto(true) },
      { text: 'Değiştir', onPress: () => savePhoto(false) },
    ]);
  };

  return (
    <View style={x.root}>
      <Header title={band.name} onBack={nav.pop} />
      <ScrollView>
        <View style={[x.listPad, s.mt12]}>
          <View style={x.profileHead}>
            <TouchableOpacity
              disabled={!isOwner || savingPhoto}
              accessibilityRole={isOwner ? 'button' : undefined}
              accessibilityLabel={
                isOwner ? 'Profil fotoğrafını değiştir' : undefined
              }
              onPress={editPhoto}>
              <Avatar name={band.name} photo={band.photo} size={92} />
              {isOwner && (
                <View style={x.photoAdd}>
                  {savingPhoto ? (
                    <ActivityIndicator color="#000000" size="small" />
                  ) : (
                    <Text style={x.photoAddText}>+</Text>
                  )}
                </View>
              )}
            </TouchableOpacity>
            <View style={s.flex1}>
              <Text style={x.bigTitle} numberOfLines={2}>
                {band.name}
              </Text>
              <Text style={s.cardSub}>
                {withEmoji(band.genre)}
                {band.city ? ` • ${band.city}` : ''}
              </Text>
              <Text style={s.cardSub}>
                {band.followerCount ?? 0} takipçi
                {pastCount > 0 ? ` • ${pastCount} geçmiş konser` : ''}
              </Text>
            </View>
          </View>
          {band.bio ? <Text style={x.body}>{band.bio}</Text> : null}

          {isMember ? (
            <TouchableOpacity
              style={s.primaryButton}
              onPress={() => nav.push({ name: 'manageBand', bandId: band.id })}>
              <Text style={s.primaryButtonText}>Grubu yönet</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[s.primaryButton, isFollowing && x.goingButton]}
              accessibilityState={{ selected: isFollowing }}
              onPress={() => toggleFollow(band.id)}>
              <Text
                style={[s.primaryButtonText, isFollowing && x.goingButtonText]}>
                {isFollowing ? 'Takip ediyorsun ✓' : 'Takip et'}
              </Text>
            </TouchableOpacity>
          )}

          {error ? (
            <View style={s.mt20}>
              <Empty title="Bazı bilgiler yüklenemedi" desc={error} />
            </View>
          ) : null}

          <SampleList
            bandId={band.id}
            onAdd={
              isMember
                ? () => nav.push({ name: 'addSample', bandId: band.id })
                : undefined
            }
          />

          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>Yaklaşan konserler</Text>
          </View>
          {upcoming.length === 0 ? (
            <Text style={s.cardSub}>Duyurulmuş konser yok.</Text>
          ) : (
            upcoming.map(e => (
              <EventCard
                key={e.id}
                event={e}
                going={going.has(e.id)}
                onPress={() => nav.push({ name: 'event', eventId: e.id })}
              />
            ))
          )}

          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>Üyeler</Text>
          </View>
          {band.members.map(m => (
            <Text key={m.uid} style={x.names}>
              @{m.username} • {withEmoji(m.instrument)}
            </Text>
          ))}

          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>Gönderiler</Text>
          </View>
          {posts.length === 0 && (
            <Text style={s.cardSub}>Henüz gönderi yok.</Text>
          )}
        </View>
        {posts.map(p => (
          <PostCard key={p.id} post={p} nav={nav} />
        ))}
      </ScrollView>
    </View>
  );
}
