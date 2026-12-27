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
import BandPicker from '../components/BandPicker';
import { Chip, Header } from '../components/common';
import ImageField from '../components/ImageField';
import NeedsBand from '../components/NeedsBand';
import { socialStyles as x } from '../components/socialStyles';
import { useSocial } from '../context/SocialContext';
import { Nav } from '../navigation/types';
import { describeError } from '../services/errors';
import { ConcertEvent, isPast, subscribeBandEvents } from '../services/events';
import { createPost } from '../services/posts';
import { bandStyles as s } from './bandStyles';

export default function CreatePostScreen({
  bandId,
  eventId,
  nav,
}: {
  bandId?: string;
  eventId?: string;
  nav: Nav;
}) {
  const { profile, myBands, bandsLoaded } = useSocial();
  const [selectedId, setSelectedId] = useState(bandId);
  const [text, setText] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [linkedId, setLinkedId] = useState(eventId);
  const [events, setEvents] = useState<ConcertEvent[]>([]);
  const [saving, setSaving] = useState(false);

  const band = myBands.find(b => b.id === selectedId) ?? myBands[0];
  const activeId = band?.id;

  useEffect(() => {
    if (!activeId) {
      return;
    }
    setEvents([]);
    return subscribeBandEvents(
      activeId,
      list => setEvents(list.filter(e => !isPast(e) && !e.cancelled)),
      e => console.warn('Konserler alınamadı:', e.message),
    );
  }, [activeId]);

  if (!band) {
    return <NeedsBand title="Gönderi paylaş" loaded={bandsLoaded} nav={nav} />;
  }

  const save = async () => {
    setSaving(true);
    try {
      const event = events.find(e => e.id === linkedId) ?? null;
      await createPost(profile, band, { text, image, event });
      nav.pop();
    } catch (e) {
      Alert.alert('Paylaşılamadı', describeError(e));
      setSaving(false);
    }
  };

  return (
    <View style={x.root}>
      <Header title="Gönderi paylaş" onBack={nav.pop} />
      <ScrollView
        contentContainerStyle={s.scrollContent}
        keyboardShouldPersistTaps="handled">
        <BandPicker
          bands={myBands}
          selectedId={band.id}
          onSelect={setSelectedId}
        />
        <Text style={s.label}>{band.name} adına paylaşıyorsun</Text>
        <TextInput
          style={[s.input, s.multilineInput]}
          placeholder="Provadan, sahneden, yeni konserden haber ver"
          placeholderTextColor="#888888"
          value={text}
          onChangeText={setText}
          multiline
          maxLength={1000}
        />
        <ImageField value={image} onChange={setImage} label="Fotoğraf ekle" />

        {events.length > 0 && (
          <>
            <Text style={s.label}>Konsere bağla</Text>
            <View style={s.chipWrap}>
              {events.map(e => (
                <Chip
                  key={e.id}
                  label={e.title}
                  active={linkedId === e.id}
                  onPress={() =>
                    setLinkedId(linkedId === e.id ? undefined : e.id)
                  }
                />
              ))}
            </View>
          </>
        )}

        <TouchableOpacity
          style={s.primaryButton}
          disabled={saving}
          onPress={save}>
          {saving ? (
            <ActivityIndicator color="#000000" />
          ) : (
            <Text style={s.primaryButtonText}>Paylaş</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}
