import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Header } from '../components/common';
import { socialStyles as x } from '../components/socialStyles';
import { useSocial } from '../context/SocialContext';
import { Nav } from '../navigation/types';
import {
  BandRequest,
  cancelBandRequest,
  respondToBandRequest,
  subscribeUserPendingRequests,
} from '../services/bands';
import { bandStyles as s } from './bandStyles';

export default function MusicianHomeScreen({ nav }: { nav: Nav }) {
  const { profile, myBands, bandsLoaded } = useSocial();
  const [incomingInvites, setIncomingInvites] = useState<BandRequest[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<BandRequest[]>([]);
  const [joinRequests, setJoinRequests] = useState<BandRequest[]>([]);
  const [busyInviteId, setBusyInviteId] = useState<string | null>(null);

  useEffect(
    () =>
      subscribeUserPendingRequests(
        profile.uid,
        (incoming, outgoing, joins) => {
          setIncomingInvites(incoming);
          setOutgoingRequests(outgoing);
          setJoinRequests(joins);
        },
        e => console.warn('Davetler alınamadı:', e.message),
      ),
    [profile.uid],
  );

  const handleInviteAction = async (req: BandRequest, accept: boolean) => {
    setBusyInviteId(req.id);
    try {
      await respondToBandRequest(req.id, accept);
      if (accept) {
        nav.push({ name: 'manageBand', bandId: req.bandId });
      }
    } catch (e: any) {
      Alert.alert('İşlem başarısız', e?.message || 'Bir hata oluştu.');
    } finally {
      setBusyInviteId(null);
    }
  };

  const hasBands = myBands.length > 0;

  return (
    <View style={x.root}>
      <Header title="Gruplarım" />
      <ScrollView contentContainerStyle={s.scrollContent}>
        {/* Gelen Grup Davetleri */}
        {incomingInvites.length > 0 && (
          <>
            <View style={s.sectionHeader}>
              <Text style={s.sectionTitle}>Gelen Grup Davetleri</Text>
              <Text style={s.sectionMeta}>
                {incomingInvites.length} davet
              </Text>
            </View>

            {incomingInvites.map(inv => {
              const busy = busyInviteId === inv.id;
              return (
                <View key={inv.id} style={s.card}>
                  <View style={s.cardHeaderRow}>
                    <View style={s.flex1}>
                      <Text style={s.cardTitle}>{inv.bandName}</Text>
                      <Text style={s.cardSub}>
                        @{inv.fromUsername} seni {inv.instrument} olarak davet
                        etti
                      </Text>
                    </View>
                    <View style={s.badge}>
                      <Text style={s.badgeText}>{inv.bandGenre}</Text>
                    </View>
                  </View>
                  <View style={[s.inlineRow, s.mt14]}>
                    <TouchableOpacity
                      style={[s.smallDarkBtn, s.flex1]}
                      disabled={busy}
                      onPress={() => handleInviteAction(inv, false)}>
                      <Text style={s.smallDarkBtnText}>Reddet</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[s.smallWhiteBtn, s.flex1]}
                      disabled={busy}
                      onPress={() => handleInviteAction(inv, true)}>
                      <Text style={s.smallWhiteBtnText}>
                        {busy ? '...' : 'Kabul Et'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </>
        )}

        {/* Gruplarım (eğer müzisyen zaten bir veya daha fazla gruptaysa) */}
        {!bandsLoaded ? (
          <View style={s.loaderWrap}>
            <ActivityIndicator color="#FFFFFF" />
          </View>
        ) : hasBands ? (
          <>
            <View style={s.sectionHeader}>
              <Text style={s.sectionTitle}>{myBands.length} gruptasın</Text>
            </View>

            {myBands.map(band => {
              const isOwner = band.ownerId === profile.uid;
              const waiting = joinRequests.filter(
                r => r.bandId === band.id,
              ).length;
              return (
                <TouchableOpacity
                  key={band.id}
                  style={s.card}
                  activeOpacity={0.8}
                  onPress={() => nav.push({ name: 'manageBand', bandId: band.id })}>
                  <View style={s.cardHeaderRow}>
                    <View style={s.flex1}>
                      <Text style={s.cardTitle}>{band.name}</Text>
                      <Text style={s.cardSub}>
                        {band.genre}
                        {band.city ? ` • ${band.city}` : ''} •{' '}
                        {band.members?.length || 1} üye
                      </Text>
                    </View>
                    <View
                      style={[
                        s.badge,
                        isOwner ? s.badgeAccent : undefined,
                      ]}>
                      <Text
                        style={[
                          s.badgeText,
                          isOwner ? s.badgeAccentText : undefined,
                        ]}>
                        {isOwner ? 'Kurucu' : 'Üye'}
                      </Text>
                    </View>
                  </View>

                  <View style={s.cardFooterRow}>
                    <Text style={s.sectionMeta}>
                      {!isOwner
                        ? `Kurucu: @${band.ownerUsername}`
                        : waiting > 0
                        ? `🔔 ${waiting} katılma isteği`
                        : 'Bekleyen istek yok'}
                    </Text>
                    <Text style={s.manageActionText}>
                      Yönet ›
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </>
        ) : (
          <View style={s.heroBlock}>
            <Text style={s.heroTitle}>Sahneye hazır mısın?</Text>
            <Text style={s.heroSubtitle}>
              Kendi grubunu kurup arkadaşlarını davet edebilir ya da mevcut
              gruplardan birine katılabilirsin.
            </Text>
          </View>
        )}

        {/* Grup Kur / Gruba Katıl Seçenekleri */}
        <View style={s.sectionHeader}>
          <Text style={s.sectionTitle}>
            {hasBands ? 'Yeni Bir Adım' : 'Nasıl Başlamak İstersin?'}
          </Text>
        </View>

        <View style={s.choiceStack}>
          <TouchableOpacity
            style={s.choiceCard}
            activeOpacity={0.8}
            onPress={() => nav.push({ name: 'createBand' })}>
            <View style={s.choiceIconBox}>
              <Text style={s.choiceIconText}>🎸</Text>
            </View>
            <View style={s.choiceBody}>
              <Text style={s.choiceTitle}>Grup Kur</Text>
              <Text style={s.choiceDesc}>
                Grubunun adını ve türünü belirle, müzisyenleri kullanıcı adıyla
                davet et.
              </Text>
            </View>
            <Text style={s.chevron}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={s.choiceCard}
            activeOpacity={0.8}
            onPress={() => nav.push({ name: 'joinBand' })}>
            <View style={s.choiceIconBox}>
              <Text style={s.choiceIconText}>🤝</Text>
            </View>
            <View style={s.choiceBody}>
              <Text style={s.choiceTitle}>Gruba Katıl</Text>
              <Text style={s.choiceDesc}>
                Grupları keşfet, katılma isteği gönder. Kurucu onaylayınca
                ekiptesin.
              </Text>
            </View>
            <Text style={s.chevron}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Gönderilen Bekleyen İstekler */}
        {outgoingRequests.length > 0 && (
          <>
            <View style={s.sectionHeader}>
              <Text style={s.sectionTitle}>Gönderdiğin İstekler</Text>
              <Text style={s.sectionMeta}>
                {outgoingRequests.length} bekliyor
              </Text>
            </View>

            {outgoingRequests.map(req => (
              <View key={req.id} style={s.card}>
                <View style={s.cardHeaderRow}>
                  <View style={s.flex1}>
                    <Text style={s.cardTitle}>{req.bandName}</Text>
                    <Text style={s.cardSub}>
                      {req.bandGenre} • {req.instrument}
                    </Text>
                  </View>
                  <View style={[s.badge, s.badgePending]}>
                    <Text style={[s.badgeText, s.badgePendingText]}>
                      ⏳ Onay Bekliyor
                    </Text>
                  </View>
                </View>
                <View style={[s.cardFooterRow, s.justifyEnd]}>
                  <TouchableOpacity
                    style={s.smallDarkBtn}
                    onPress={() => cancelBandRequest(req.id)}>
                    <Text style={s.smallDarkBtnText}>İsteği İptal Et</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}
