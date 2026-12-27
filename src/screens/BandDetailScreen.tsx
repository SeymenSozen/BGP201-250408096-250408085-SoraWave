import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import SampleList from '../components/SampleList';
import { INSTRUMENTS, withEmoji } from '../constants/music';
import { Nav } from '../navigation/types';
import { UserProfile } from '../services/auth';
import {
  Band,
  BandRequest,
  cancelBandRequest,
  inviteMusicianToBand,
  leaveBand,
  removeBandMember,
  respondToBandRequest,
  subscribeBand,
  subscribeBandRequests,
} from '../services/bands';
import { bandStyles as s } from './bandStyles';

interface Props {
  profile: UserProfile;
  bandId: string;
  onBack: () => void;
  nav: Nav;
}

export default function BandDetailScreen({
  profile,
  bandId,
  onBack,
  nav,
}: Props) {
  const [band, setBand] = useState<Band | null>(null);
  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState<BandRequest[]>([]);

  const [inviteUsername, setInviteUsername] = useState('');
  const [inviteInstrument, setInviteInstrument] = useState('Gitar');
  const [inviting, setInviting] = useState(false);
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null);

  useEffect(() => {
    const unsubBand = subscribeBand(
      bandId,
      data => {
        setBand(data);
        setLoading(false);
      },
      () => setLoading(false),
    );
    const unsubReq = subscribeBandRequests(bandId, setRequests);
    return () => {
      unsubBand();
      unsubReq();
    };
  }, [bandId]);

  if (loading) {
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.centerContainer}>
          <ActivityIndicator color="#FFFFFF" />
        </View>
      </SafeAreaView>
    );
  }

  if (!band) {
    return (
      <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
        <View style={s.topBar}>
          <TouchableOpacity style={s.backButton} onPress={onBack}>
            <Text style={s.backText}>← Geri</Text>
          </TouchableOpacity>
          <Text style={s.screenTitle}>Grup Bulunamadı</Text>
        </View>
        <View style={s.scrollContent}>
          <View style={s.emptyBox}>
            <Text style={s.emptyTitle}>Bu grup artık mevcut değil.</Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const isOwner = band.ownerId === profile.uid;
  const isMember = band.memberIds?.includes(profile.uid);
  const joinRequests = requests.filter(r => r.type === 'join_request');
  const sentInvites = requests.filter(r => r.type === 'invite');

  const handleInviteMusician = async () => {
    if (!inviteUsername.trim()) {
      Alert.alert('Eksik bilgi', 'Davet edilecek müzisyenin kullanıcı adını yaz.');
      return;
    }
    setInviting(true);
    try {
      const target = await inviteMusicianToBand(
        profile,
        band,
        inviteUsername,
        inviteInstrument,
      );
      setInviteUsername('');
      Alert.alert('Davet gönderildi', `@${target} kullanıcısına grup daveti iletildi.`);
    } catch (e: any) {
      Alert.alert('Davet gönderilemedi', e?.message || 'Bir hata oluştu.');
    } finally {
      setInviting(false);
    }
  };

  const handleRespond = async (requestId: string, accept: boolean) => {
    setBusyRequestId(requestId);
    try {
      await respondToBandRequest(requestId, accept);
    } catch (e: any) {
      Alert.alert('İşlem başarısız', e?.message || 'Bir hata oluştu.');
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleRemoveMember = (targetUid: string, targetUsername: string) => {
    Alert.alert(
      'Üyeyi Çıkar',
      `@${targetUsername} gruptan çıkarılsın mı?`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Çıkar',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeBandMember(band.id, profile.uid, targetUid);
            } catch (e: any) {
              Alert.alert('Hata', e?.message || 'Üye çıkarılamadı.');
            }
          },
        },
      ],
    );
  };

  const handleLeaveBand = () => {
    Alert.alert(
      'Gruptan Ayrıl',
      `"${band.name}" grubundan ayrılmak istediğine emin misin?`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Ayrıl',
          style: 'destructive',
          onPress: async () => {
            try {
              await leaveBand(band.id, profile.uid);
              onBack();
            } catch (e: any) {
              Alert.alert('Hata', e?.message || 'Gruptan ayrılınamadı.');
            }
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <View style={s.topBar}>
        <TouchableOpacity style={s.backButton} onPress={onBack}>
          <Text style={s.backText}>← Geri</Text>
        </TouchableOpacity>
        <View style={s.flex1}>
          <Text style={[s.screenTitle, s.noFlex]} numberOfLines={1}>
            {band.name}
          </Text>
          <Text style={s.userBadgeText}>
            {band.genre}
            {band.city ? ` • ${band.city}` : ''}
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={s.scrollContent}
        keyboardShouldPersistTaps="handled">
        {band.bio ? (
          <View style={s.card}>
            <Text style={s.cardBio}>{band.bio}</Text>
          </View>
        ) : null}

        {isMember && (
          <>
            <View style={[s.inlineRow, s.mb14]}>
              <TouchableOpacity
                style={[s.smallWhiteBtn, s.flex1]}
                onPress={() =>
                  nav.push({ name: 'createEvent', bandId: band.id })
                }>
                <Text style={s.smallWhiteBtnText}>Konser ekle</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.smallWhiteBtn, s.flex1]}
                onPress={() =>
                  nav.push({ name: 'createPost', bandId: band.id })
                }>
                <Text style={s.smallWhiteBtnText}>Gönderi paylaş</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={[s.smallDarkBtn, s.mb14]}
              onPress={() => nav.push({ name: 'band', bandId: band.id })}>
              <Text style={s.smallDarkBtnText}>
                Dinleyicilerin gördüğü sayfayı aç
              </Text>
            </TouchableOpacity>
          </>
        )}

        {isMember && (
          <View style={s.mb14}>
            <SampleList
              bandId={band.id}
              onAdd={() => nav.push({ name: 'addSample', bandId: band.id })}
            />
          </View>
        )}

        {/* Gelen Katılma İstekleri (Kurucu) */}
        {isOwner && (
          <>
            <View style={s.sectionHeader}>
              <Text style={s.sectionTitle}>Katılma İstekleri</Text>
              <Text style={s.sectionMeta}>{joinRequests.length} bekliyor</Text>
            </View>

            {joinRequests.length === 0 ? (
              <View style={s.emptyBox}>
                <Text style={s.emptyDesc}>
                  Şu an bekleyen katılım isteği yok.
                </Text>
              </View>
            ) : (
              joinRequests.map(req => {
                const busy = busyRequestId === req.id;
                return (
                  <View key={req.id} style={s.card}>
                    <View style={s.cardHeaderRow}>
                      <View style={s.flex1}>
                        <Text style={s.cardTitle}>@{req.fromUsername}</Text>
                        <Text style={s.cardSub}>
                          {withEmoji(req.instrument)} olarak katılmak istiyor
                        </Text>
                      </View>
                      <View style={[s.badge, s.badgePending]}>
                        <Text style={[s.badgeText, s.badgePendingText]}>
                          İstek
                        </Text>
                      </View>
                    </View>
                    {req.message ? (
                      <Text style={s.cardBio}>"{req.message}"</Text>
                    ) : null}
                    <View style={[s.inlineRow, s.mt14]}>
                      <TouchableOpacity
                        style={[s.smallDarkBtn, s.flex1]}
                        disabled={busy}
                        onPress={() => handleRespond(req.id, false)}>
                        <Text style={s.smallDarkBtnText}>Reddet</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[s.smallWhiteBtn, s.flex1]}
                        disabled={busy}
                        onPress={() => handleRespond(req.id, true)}>
                        <Text style={s.smallWhiteBtnText}>
                          {busy ? '...' : 'Onayla'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })
            )}

            {/* Kullanıcı Adı ile Müzisyen Davet Et */}
            <View style={s.sectionHeader}>
              <Text style={s.sectionTitle}>Müzisyen Davet Et</Text>
            </View>
            <View style={s.card}>
              <View style={s.inlineRow}>
                <TextInput
                  style={[s.input, s.flex1]}
                  placeholder="Kullanıcı adı (örn. seymo)"
                  placeholderTextColor="#666666"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={inviteUsername}
                  onChangeText={setInviteUsername}
                />
                <TouchableOpacity
                  style={[s.smallWhiteBtn, s.inlineSubmitBtn]}
                  disabled={inviting}
                  onPress={handleInviteMusician}>
                  {inviting ? (
                    <ActivityIndicator color="#000000" size="small" />
                  ) : (
                    <Text style={s.smallWhiteBtnText}>Davet Et</Text>
                  )}
                </TouchableOpacity>
              </View>

              <Text style={s.chipGroupLabel}>
                Önerilen rol / enstrüman:
              </Text>
              <View style={s.chipWrap}>
                {INSTRUMENTS.map(inst => {
                  const active = inviteInstrument === inst;
                  return (
                    <TouchableOpacity
                      key={inst}
                      style={[s.chip, active && s.chipActive]}
                      onPress={() => setInviteInstrument(inst)}>
                      <Text style={[s.chipText, active && s.chipTextActive]}>
                        {withEmoji(inst)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {sentInvites.length > 0 && (
                <View style={s.subSectionDivider}>
                  <Text style={[s.cardSub, s.mb6]}>
                    Bekleyen Davetler
                  </Text>
                  {sentInvites.map(inv => (
                    <View key={inv.id} style={s.pendingInviteRow}>
                      <Text style={s.memberName}>
                        @{inv.toUsername} · {inv.instrument}
                      </Text>
                      <TouchableOpacity
                        onPress={() => cancelBandRequest(inv.id)}>
                        <Text style={s.cancelLinkText}>
                          İptal et
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </>
        )}

        {/* Üyeler Listesi */}
        <View style={s.sectionHeader}>
          <Text style={s.sectionTitle}>Grup Üyeleri</Text>
          <Text style={s.sectionMeta}>{band.members?.length || 0} üye</Text>
        </View>

        <View style={s.card}>
          {(band.members || []).map((member, index) => {
            const isLast = index === band.members.length - 1;
            const initial = (member.username || '?')[0].toUpperCase();
            return (
              <View
                key={member.uid}
                style={[s.memberRow, isLast && s.noBorderBottom]}>
                <View style={s.memberAvatar}>
                  <Text style={s.memberAvatarText}>{initial}</Text>
                </View>
                <View style={s.memberInfo}>
                  <Text style={s.memberName}>@{member.username}</Text>
                  <Text style={s.memberInstrument}>{withEmoji(member.instrument)}</Text>
                </View>
                {member.role === 'founder' ? (
                  <View style={[s.badge, s.badgeAccent]}>
                    <Text style={[s.badgeText, s.badgeAccentText]}>Kurucu</Text>
                  </View>
                ) : isOwner ? (
                  <TouchableOpacity
                    style={s.smallDarkBtn}
                    onPress={() =>
                      handleRemoveMember(member.uid, member.username)
                    }>
                    <Text style={s.smallDarkBtnText}>Çıkar</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={s.badge}>
                    <Text style={s.badgeText}>Üye</Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>

        {!isOwner && isMember && (
          <TouchableOpacity style={s.dangerBtn} onPress={handleLeaveBand}>
            <Text style={s.dangerBtnText}>Gruptan Ayrıl</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
