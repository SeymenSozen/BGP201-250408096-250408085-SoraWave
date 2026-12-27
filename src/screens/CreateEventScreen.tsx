import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import BandPicker from '../components/BandPicker';
import { Chip, Header } from '../components/common';
import DatePicker from '../components/DatePicker';
import ImageField from '../components/ImageField';
import NeedsBand from '../components/NeedsBand';
import { socialStyles as x } from '../components/socialStyles';
import { useSocial } from '../context/SocialContext';
import { Nav } from '../navigation/types';
import { describeError } from '../services/errors';
import { createEvent } from '../services/events';
import { combineDateTime } from '../utils/date';
import { suggestCities } from '../utils/geo';
import { bandStyles as s } from './bandStyles';

export default function CreateEventScreen({
  bandId,
  nav,
}: {
  bandId?: string;
  nav: Nav;
}) {
  const { profile, myBands, bandsLoaded } = useSocial();
  const [selectedId, setSelectedId] = useState(bandId);
  const [title, setTitle] = useState('');
  const [day, setDay] = useState<Date | null>(null);
  const [time, setTime] = useState('20:00');
  const [venue, setVenue] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState<string | null>(null);
  const [price, setPrice] = useState('');
  const [ticketUrl, setTicketUrl] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const band = myBands.find(b => b.id === selectedId) ?? myBands[0];
  if (!band) {
    return <NeedsBand title="Konser ekle" loaded={bandsLoaded} nav={nav} />;
  }
  const cityValue = city ?? band.city ?? '';
  const suggestions = suggestCities(cityValue);

  const save = async () => {
    if (!day) {
      Alert.alert('Eksik bilgi', 'Takvimden konser gününü seç.');
      return;
    }
    const startsAt = combineDateTime(day, time);
    if (startsAt === null) {
      Alert.alert('Saat geçersiz', 'Saati 20:30 biçiminde yaz.');
      return;
    }
    setSaving(true);
    try {
      const eventId = await createEvent(profile, band, {
        title,
        description,
        venue,
        address,
        city: cityValue,
        startsAt,
        price,
        ticketUrl,
        image,
      });
      nav.replace({ name: 'event', eventId, justCreated: true });
    } catch (e) {
      Alert.alert('Konser eklenemedi', describeError(e));
      setSaving(false);
    }
  };

  return (
    <View style={x.root}>
      <Header title="Konser ekle" onBack={nav.pop} />
      <ScrollView
        contentContainerStyle={s.scrollContent}
        keyboardShouldPersistTaps="handled">
        <BandPicker
          bands={myBands}
          selectedId={band.id}
          onSelect={setSelectedId}
        />

        <Text style={s.label}>Konser adı</Text>
        <TextInput
          style={s.input}
          placeholder={`${band.name} Konseri`}
          placeholderTextColor="#888888"
          value={title}
          onChangeText={setTitle}
          maxLength={80}
        />

        <Text style={s.label}>Gün *</Text>
        <DatePicker value={day} onChange={setDay} />

        <Text style={s.label}>Saat *</Text>
        <TextInput
          style={s.input}
          placeholder="20:30"
          placeholderTextColor="#888888"
          value={time}
          onChangeText={setTime}
          keyboardType="numbers-and-punctuation"
          maxLength={5}
        />

        <Text style={s.label}>Mekan *</Text>
        <TextInput
          style={s.input}
          placeholder="Sahnenin veya mekanın adı"
          placeholderTextColor="#888888"
          value={venue}
          onChangeText={setVenue}
          maxLength={60}
        />

        <Text style={s.label}>Şehir *</Text>
        <TextInput
          style={s.input}
          placeholder="Örn. İstanbul"
          placeholderTextColor="#888888"
          value={cityValue}
          onChangeText={setCity}
          maxLength={30}
        />
        {suggestions.length > 0 && (
          <View style={[s.chipWrap, s.mt10]}>
            {suggestions.map(name => (
              <Chip
                key={name}
                label={name}
                active={false}
                onPress={() => setCity(name)}
              />
            ))}
          </View>
        )}
        <Text style={x.hint}>
          İl adını yazarsan konser yakındaki dinleyicilere gösterilir.
        </Text>

        <Text style={s.label}>Adres</Text>
        <TextInput
          style={s.input}
          placeholder="Semt, sokak, numara"
          placeholderTextColor="#888888"
          value={address}
          onChangeText={setAddress}
          maxLength={120}
        />

        <Text style={s.label}>Giriş ücreti</Text>
        <TextInput
          style={s.input}
          placeholder="Örn. 250 TL veya Ücretsiz"
          placeholderTextColor="#888888"
          value={price}
          onChangeText={setPrice}
          maxLength={30}
        />

        <Text style={s.label}>Bilet bağlantısı</Text>
        <TextInput
          style={s.input}
          placeholder="https://"
          placeholderTextColor="#888888"
          value={ticketUrl}
          onChangeText={setTicketUrl}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          maxLength={300}
        />

        <Text style={s.label}>Açıklama</Text>
        <TextInput
          style={[s.input, s.multilineInput]}
          placeholder="Programı, konuk sanatçıları, yaş sınırını yaz"
          placeholderTextColor="#888888"
          value={description}
          onChangeText={setDescription}
          multiline
          maxLength={1000}
        />

        <ImageField value={image} onChange={setImage} label="Afiş ekle" />

        <TouchableOpacity
          style={s.primaryButton}
          disabled={saving}
          onPress={save}>
          {saving ? (
            <ActivityIndicator color="#000000" />
          ) : (
            <Text style={s.primaryButtonText}>Konseri duyur</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}
