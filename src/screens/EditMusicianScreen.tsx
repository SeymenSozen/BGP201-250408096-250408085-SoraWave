import React, { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Chip, Header, Loading } from '../components/common';
import { socialStyles as x } from '../components/socialStyles';
import { INSTRUMENTS, withEmoji } from '../constants/music';
import { useSocial } from '../context/SocialContext';
import { Nav } from '../navigation/types';
import { describeError } from '../services/errors';
import { saveMusicianCard, subscribeMusicianCard } from '../services/musicians';
import { bandStyles as s } from './bandStyles';

export default function EditMusicianScreen({ nav }: { nav: Nav }) {
  const { profile } = useSocial();
  const [ready, setReady] = useState(false);
  const [instrument, setInstrument] = useState(INSTRUMENTS[0]);
  const [city, setCity] = useState('');
  const [bio, setBio] = useState('');
  const [looking, setLooking] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let filled = false;
    return subscribeMusicianCard(
      profile.uid,
      card => {
        // Form yalnızca ilk yüklemede doldurulur; yazılanın üstüne yazılmaz.
        if (card && !filled) {
          filled = true;
          setInstrument(card.instrument);
          setCity(card.city);
          setBio(card.bio);
          setLooking(card.lookingForBand);
        }
        setReady(true);
      },
      e => {
        Alert.alert('Kart yüklenemedi', describeError(e));
        setReady(true);
      },
    );
  }, [profile.uid]);

  const save = async () => {
    setSaving(true);
    try {
      await saveMusicianCard(profile, {
        instrument,
        city,
        bio,
        lookingForBand: looking,
      });
      nav.pop();
    } catch (e) {
      Alert.alert('Kaydedilemedi', describeError(e));
      setSaving(false);
    }
  };

  return (
    <View style={x.root}>
      <Header title="Müzisyen kartın" onBack={nav.pop} />
      {!ready ? (
        <Loading />
      ) : (
        <ScrollView
          contentContainerStyle={s.scrollContent}
          keyboardShouldPersistTaps="handled">
          <Text style={s.heroSubtitle}>
            Bu kart Keşfet bölümünde diğer müzisyenlere görünür.
          </Text>
          <Text style={s.label}>Enstrüman</Text>
          <View style={s.chipWrap}>
            {INSTRUMENTS.map(i => (
              <Chip
                key={i}
                label={withEmoji(i)}
                active={instrument === i}
                onPress={() => setInstrument(i)}
              />
            ))}
          </View>
          <Text style={s.label}>Şehir</Text>
          <TextInput
            style={s.input}
            placeholder="Örn. İzmir"
            placeholderTextColor="#888888"
            value={city}
            onChangeText={setCity}
            maxLength={30}
          />
          <Text style={s.label}>Hakkında</Text>
          <TextInput
            style={[s.input, s.multilineInput]}
            placeholder="Ne çaldığını, kimlerle çalmak istediğini yaz"
            placeholderTextColor="#888888"
            value={bio}
            onChangeText={setBio}
            multiline
            maxLength={220}
          />
          <View style={x.switchRow}>
            <Text style={s.memberName}>Grup arıyorum</Text>
            <Switch
              accessibilityLabel="Grup arıyorum"
              value={looking}
              onValueChange={setLooking}
              trackColor={{ false: '#303030', true: '#1E5230' }}
              thumbColor={looking ? '#6EE798' : '#AAAAAA'}
            />
          </View>
          <TouchableOpacity
            style={s.primaryButton}
            disabled={saving}
            onPress={save}>
            <Text style={s.primaryButtonText}>
              {saving ? 'Kaydediliyor...' : 'Kaydet'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      )}
    </View>
  );
}
