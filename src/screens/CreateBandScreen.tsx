import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { INSTRUMENTS, MUSIC_GENRES, withEmoji } from '../constants/music';
import { UserProfile } from '../services/auth';
import { Band, createBand } from '../services/bands';
import { bandStyles as s } from './bandStyles';

interface Props {
  profile: UserProfile;
  onBack: () => void;
  onCreated: (band: Band) => void;
}

export default function CreateBandScreen({
  profile,
  onBack,
  onCreated,
}: Props) {
  const [name, setName] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('Indie Rock');
  const [customGenre, setCustomGenre] = useState('');
  const [city, setCity] = useState('');
  const [selectedInstrument, setSelectedInstrument] = useState('Vokal');
  const [customInstrument, setCustomInstrument] = useState('');
  const [bio, setBio] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    const genre =
      selectedGenre === 'Diğer' ? customGenre.trim() : selectedGenre;
    const instrument =
      selectedInstrument === 'Diğer'
        ? customInstrument.trim()
        : selectedInstrument;

    if (name.trim().length < 2) {
      Alert.alert('Eksik bilgi', 'Grup adı en az 2 karakter olmalı.');
      return;
    }
    if (!genre) {
      Alert.alert('Eksik bilgi', 'Lütfen müzik türünü seç veya yaz.');
      return;
    }
    if (!instrument) {
      Alert.alert('Eksik bilgi', 'Lütfen gruptaki rolünü/enstrümanını seç.');
      return;
    }

    setLoading(true);
    try {
      const band = await createBand(profile, {
        name,
        genre,
        city,
        instrument,
        bio,
      });
      onCreated(band);
    } catch (e: any) {
      Alert.alert(
        'Grup kurulamadı',
        e?.message || 'Bir hata oluştu. Lütfen tekrar dene.',
      );
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <View style={s.topBar}>
        <TouchableOpacity style={s.backButton} onPress={onBack}>
          <Text style={s.backText}>← Geri</Text>
        </TouchableOpacity>
        <Text style={s.screenTitle}>Grup Kur</Text>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={s.container}>
        <ScrollView
          contentContainerStyle={s.scrollContent}
          keyboardShouldPersistTaps="handled">
          <Text style={s.heroSubtitle}>
            Grubunu kurduktan sonra müzisyenleri kullanıcı adıyla davet
            edebilir, gelen katılma isteklerini onaylayabilirsin.
          </Text>

          <Text style={s.label}>Grup Adı *</Text>
          <TextInput
            style={s.input}
            placeholder="Örn. Gece Yolcuları"
            placeholderTextColor="#666666"
            value={name}
            onChangeText={setName}
            maxLength={40}
          />

          <Text style={s.label}>Müzik Türü *</Text>
          <View style={s.chipWrap}>
            {[...MUSIC_GENRES, 'Diğer'].map(genre => {
              const active = selectedGenre === genre;
              return (
                <TouchableOpacity
                  key={genre}
                  style={[s.chip, active && s.chipActive]}
                  onPress={() => setSelectedGenre(genre)}>
                  <Text style={[s.chipText, active && s.chipTextActive]}>
                    {withEmoji(genre)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {selectedGenre === 'Diğer' && (
            <TextInput
              style={[s.input, s.mt10]}
              placeholder="Müzik türünü yaz (örn. Synthpop)"
              placeholderTextColor="#666666"
              value={customGenre}
              onChangeText={setCustomGenre}
            />
          )}

          <Text style={s.label}>Şehir</Text>
          <TextInput
            style={s.input}
            placeholder="Örn. İstanbul"
            placeholderTextColor="#666666"
            value={city}
            onChangeText={setCity}
            maxLength={30}
          />

          <Text style={s.label}>Senin Enstrümanın / Rolün *</Text>
          <View style={s.chipWrap}>
            {[...INSTRUMENTS, 'Diğer'].map(inst => {
              const active = selectedInstrument === inst;
              return (
                <TouchableOpacity
                  key={inst}
                  style={[s.chip, active && s.chipActive]}
                  onPress={() => setSelectedInstrument(inst)}>
                  <Text style={[s.chipText, active && s.chipTextActive]}>
                    {withEmoji(inst)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {selectedInstrument === 'Diğer' && (
            <TextInput
              style={[s.input, s.mt10]}
              placeholder="Enstrüman veya rol yaz (örn. Saksafon)"
              placeholderTextColor="#666666"
              value={customInstrument}
              onChangeText={setCustomInstrument}
            />
          )}

          <Text style={s.label}>Grup Hakkında</Text>
          <TextInput
            style={[s.input, s.multilineInput]}
            placeholder="Grubunuzun tarzından, sahne planlarınızdan kısaca bahset..."
            placeholderTextColor="#666666"
            multiline
            value={bio}
            onChangeText={setBio}
            maxLength={220}
          />

          <TouchableOpacity
            style={s.primaryButton}
            activeOpacity={0.85}
            disabled={loading}
            onPress={handleCreate}>
            {loading ? (
              <ActivityIndicator color="#000000" />
            ) : (
              <Text style={s.primaryButtonText}>Grubu Oluştur</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
