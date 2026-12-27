import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { INSTRUMENTS, withEmoji } from '../constants/music';
import { UserProfile } from '../services/auth';
import {
  Band,
  BandRequest,
  cancelBandRequest,
  sendJoinRequest,
  subscribeAllBands,
  subscribeUserPendingRequests,
} from '../services/bands';
import { foldTurkish } from '../utils/text';
import { bandStyles as s } from './bandStyles';

interface Props {
  profile: UserProfile;
  onBack: () => void;
  onJoined: (bandId: string) => void;
}

export default function JoinBandScreen({ profile, onBack, onJoined }: Props) {
  const [bands, setBands] = useState<Band[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [outgoingRequests, setOutgoingRequests] = useState<BandRequest[]>([]);

  const [search, setSearch] = useState('');

  const [selectedBand, setSelectedBand] = useState<Band | null>(null);
  const [requestInstrument, setRequestInstrument] = useState('Gitar');
  const [requestMessage, setRequestMessage] = useState('');
  const [sendingRequest, setSendingRequest] = useState(false);

  useEffect(() => {
    const unsubBands = subscribeAllBands(
      list => {
        setBands(list);
        setLoadingList(false);
      },
      () => setLoadingList(false),
    );
    const unsubReq = subscribeUserPendingRequests(
      profile.uid,
      (_incoming, outgoing) => {
        setOutgoingRequests(outgoing);
      },
    );
    return () => {
      unsubBands();
      unsubReq();
    };
  }, [profile.uid]);

  const pendingByBandId = useMemo(() => {
    const map = new Map<string, BandRequest>();
    outgoingRequests.forEach(r => map.set(r.bandId, r));
    return map;
  }, [outgoingRequests]);

  const filteredBands = useMemo(() => {
    const q = foldTurkish(search.trim());
    if (!q) {
      return bands;
    }
    return bands.filter(
      b =>
        foldTurkish(b.name).includes(q) ||
        foldTurkish(b.genre).includes(q) ||
        foldTurkish(b.city || '').includes(q) ||
        foldTurkish(b.ownerUsername || '').includes(q),
    );
  }, [bands, search]);

  const handleSendJoinRequest = async () => {
    if (!selectedBand) {
      return;
    }
    setSendingRequest(true);
    try {
      await sendJoinRequest(
        profile,
        selectedBand,
        requestInstrument,
        requestMessage,
      );
      const targetName = selectedBand.name;
      setSelectedBand(null);
      setRequestMessage('');
      Alert.alert(
        'İstek gönderildi',
        `"${targetName}" kurucusuna katılım isteğin iletildi. Onaylandığında grubun burada ve ana ekranda görünecek.`,
      );
    } catch (e: any) {
      Alert.alert('İstek gönderilemedi', e?.message || 'Bir hata oluştu.');
    } finally {
      setSendingRequest(false);
    }
  };

  const handleCancelRequest = async (req: BandRequest) => {
    try {
      await cancelBandRequest(req.id);
    } catch (e: any) {
      Alert.alert('Hata', e?.message || 'İstek iptal edilemedi.');
    }
  };

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <View style={s.topBar}>
        <TouchableOpacity style={s.backButton} onPress={onBack}>
          <Text style={s.backText}>← Geri</Text>
        </TouchableOpacity>
        <Text style={s.screenTitle}>Gruba Katıl</Text>
      </View>

      <ScrollView
        contentContainerStyle={s.scrollContent}
        keyboardShouldPersistTaps="handled">
        <Text style={[s.heroSubtitle, s.mb14]}>
          Çalmak istediğin gruba istek gönder. Kurucu onaylayınca gruba
          eklenirsin.
        </Text>

        {/* Mevcut Gruplar Listesi */}
        <View style={s.sectionHeader}>
          <Text style={s.sectionTitle}>Mevcut Gruplar</Text>
          <Text style={s.sectionMeta}>{filteredBands.length} grup</Text>
        </View>

        <TextInput
          style={[s.input, s.mb14]}
          placeholder="Grup adı, müzik türü veya şehir ara..."
          placeholderTextColor="#666666"
          value={search}
          onChangeText={setSearch}
        />

        {loadingList ? (
          <View style={s.loaderWrap}>
            <ActivityIndicator color="#FFFFFF" />
          </View>
        ) : filteredBands.length === 0 ? (
          <View style={s.emptyBox}>
            <Text style={s.emptyTitle}>
              {bands.length === 0
                ? 'Henüz kurulmuş grup yok'
                : 'Aramana uygun grup bulunamadı'}
            </Text>
            <Text style={s.emptyDesc}>
              {bands.length === 0
                ? 'İlk grubu sen kurabilirsin!'
                : 'Farklı bir grup adı veya müzik türü deneyebilirsin.'}
            </Text>
          </View>
        ) : (
          filteredBands.map(band => {
            const isMember = band.memberIds?.includes(profile.uid);
            const pendingReq = pendingByBandId.get(band.id);

            return (
              <TouchableOpacity
                key={band.id}
                style={s.card}
                activeOpacity={isMember ? 0.8 : 1}
                onPress={isMember ? () => onJoined(band.id) : undefined}>
                <View style={s.cardHeaderRow}>
                  <View style={s.flex1}>
                    <Text style={s.cardTitle}>{band.name}</Text>
                    <Text style={s.cardSub}>
                      Kurucu: @{band.ownerUsername}
                      {band.city ? ` • ${band.city}` : ''}
                    </Text>
                  </View>
                  <View style={s.badge}>
                    <Text style={s.badgeText}>{withEmoji(band.genre)}</Text>
                  </View>
                </View>

                {band.bio ? <Text style={s.cardBio}>{band.bio}</Text> : null}

                <View style={s.cardFooterRow}>
                  <Text style={s.sectionMeta}>
                    {band.members?.length || band.memberIds?.length || 1} üye
                  </Text>

                  {isMember ? (
                    <View style={[s.badge, s.badgeAccent]}>
                      <Text style={[s.badgeText, s.badgeAccentText]}>
                        ✓ Üyesin · Aç
                      </Text>
                    </View>
                  ) : pendingReq ? (
                    <View style={s.inlineRow}>
                      <View style={[s.badge, s.badgePending]}>
                        <Text style={[s.badgeText, s.badgePendingText]}>
                          ⏳ İstek Gönderildi
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={s.smallDarkBtn}
                        onPress={() => handleCancelRequest(pendingReq)}>
                        <Text style={s.smallDarkBtnText}>İptal</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={s.smallWhiteBtn}
                      onPress={() => setSelectedBand(band)}>
                      <Text style={s.smallWhiteBtnText}>
                        Katılma İsteği Gönder
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* Katılma İsteği Bottom Sheet */}
      {selectedBand && (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={s.modalBackdrop}>
          <Pressable
            style={s.flex1}
            onPress={() => !sendingRequest && setSelectedBand(null)}
          />
          <View style={s.modalSheet}>
            <ScrollView
              bounces={false}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              <Text style={s.modalTitle}>{selectedBand.name}</Text>
              <Text style={s.modalSub}>
                {selectedBand.genre}
                {selectedBand.city ? ` • ${selectedBand.city}` : ''}
              </Text>

              <Text style={s.label}>Gruptaki Enstrümanın / Rolün</Text>
              <View style={s.chipWrap}>
                {INSTRUMENTS.map(inst => {
                  const active = requestInstrument === inst;
                  return (
                    <TouchableOpacity
                      key={inst}
                      style={[s.chip, active && s.chipActive]}
                      onPress={() => setRequestInstrument(inst)}>
                      <Text style={[s.chipText, active && s.chipTextActive]}>
                        {withEmoji(inst)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={s.label}>Kurucuya Mesaj (isteğe bağlı)</Text>
              <TextInput
                style={[s.input, s.multilineInput]}
                placeholder="Örn. Selam! Elektro gitar çalıyorum, sizinle çalmak isterim."
                placeholderTextColor="#666666"
                multiline
                value={requestMessage}
                onChangeText={setRequestMessage}
                maxLength={140}
              />

              <View style={[s.inlineRow, s.mt20]}>
                <TouchableOpacity
                  style={[s.smallDarkBtn, s.modalActionBtn]}
                  disabled={sendingRequest}
                  onPress={() => setSelectedBand(null)}>
                  <Text style={s.smallDarkBtnText}>Vazgeç</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[s.smallWhiteBtn, s.modalActionBtn]}
                  disabled={sendingRequest}
                  onPress={handleSendJoinRequest}>
                  {sendingRequest ? (
                    <ActivityIndicator color="#000000" size="small" />
                  ) : (
                    <Text style={s.smallWhiteBtnText}>İsteği Gönder</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}
