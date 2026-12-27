import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Chip, Header } from '../components/common';
import NeedsBand from '../components/NeedsBand';
import { socialStyles as x } from '../components/socialStyles';
import { useSocial } from '../context/SocialContext';
import { Nav } from '../navigation/types';
import { describeError } from '../services/errors';
import {
  addSample,
  makeSample,
  PickedSong,
  pickSong,
  playPreview,
  SampleAudio,
  stopSample,
} from '../services/samples';
import { bandStyles as s } from './bandStyles';

const STARTS = [0, 30, 60, 90, 120, 150, 180];
const label = (sec: number) =>
  `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

export default function AddSampleScreen({
  bandId,
  nav,
}: {
  bandId: string;
  nav: Nav;
}) {
  const { profile, myBands, bandsLoaded } = useSocial();
  const [song, setSong] = useState<PickedSong | null>(null);
  const [title, setTitle] = useState('');
  const [start, setStart] = useState(0);
  const [busy, setBusy] = useState<'pick' | 'preview' | 'save' | null>(null);
  const [playing, setPlaying] = useState(false);
  // Aynı bölüm önizleme ve kayıt için iki kez dönüştürülmez.
  const made = useRef<{ key: string; sample: SampleAudio } | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      stopSample();
    };
  }, []);

  const band = myBands.find(b => b.id === bandId);
  if (!band) {
    return <NeedsBand title="Şarkı ekle" loaded={bandsLoaded} nav={nav} />;
  }

  const prepare = async (picked: PickedSong) => {
    const key = `${picked.uri}|${start}`;
    if (made.current?.key !== key) {
      made.current = {
        key,
        sample: await makeSample(picked.uri, start * 1000),
      };
    }
    return made.current.sample;
  };

  const run = async (
    kind: 'pick' | 'preview' | 'save',
    errorTitle: string,
    job: () => Promise<void>,
  ) => {
    setBusy(kind);
    try {
      await job();
    } catch (e) {
      Alert.alert(errorTitle, describeError(e));
    } finally {
      setBusy(null);
    }
  };

  const pick = () =>
    run('pick', 'Şarkı açılamadı', async () => {
      stopSample();
      const picked = await pickSong();
      if (picked) {
        setSong(picked);
        setTitle(picked.name.slice(0, 60));
        setStart(0);
      }
    });

  const preview = (picked: PickedSong) => {
    if (playing) {
      stopSample();
      return;
    }
    run('preview', 'Çalınamadı', async () => {
      const sample = await prepare(picked);
      if (!mounted.current) {
        return;
      }
      setPlaying(true);
      playPreview(sample)
        .catch(e => Alert.alert('Çalınamadı', describeError(e)))
        .finally(() => setPlaying(false));
    });
  };

  const save = (picked: PickedSong) =>
    run('save', 'Şarkı eklenemedi', async () => {
      stopSample();
      await addSample(profile, band, title, await prepare(picked));
      nav.pop();
    });

  const starts = song
    ? STARTS.filter(sec => sec === 0 || sec * 1000 + 5000 < song.durationMs)
    : [];

  return (
    <View style={x.root}>
      <Header title="Şarkı ekle" onBack={nav.pop} />
      <ScrollView
        contentContainerStyle={s.scrollContent}
        keyboardShouldPersistTaps="handled">
        <Text style={s.heroSubtitle}>
          Telefonundan bir şarkı seç, 30 saniyelik bölümü {band.name} sayfasında
          ve konserlerinde dinlensin. Yalnızca paylaşma hakkın olan müziği
          yükle.
        </Text>
        <TouchableOpacity
          style={[s.smallDarkBtn, x.secondaryBtn, s.mt20]}
          disabled={!!busy}
          onPress={pick}>
          <Text style={s.smallDarkBtnText}>
            {song ? 'Başka şarkı seç' : 'Şarkı seç'}
          </Text>
        </TouchableOpacity>

        {song && (
          <>
            <Text style={s.label}>Şarkının adı</Text>
            <TextInput
              style={s.input}
              value={title}
              onChangeText={setTitle}
              placeholder="Şarkının adı"
              placeholderTextColor="#888888"
              maxLength={60}
            />
            {starts.length > 1 && (
              <>
                <Text style={s.label}>Nereden başlasın?</Text>
                <View style={s.chipWrap}>
                  {starts.map(sec => (
                    <Chip
                      key={sec}
                      label={label(sec)}
                      active={start === sec}
                      onPress={() => {
                        stopSample();
                        setStart(sec);
                      }}
                    />
                  ))}
                </View>
              </>
            )}
            <TouchableOpacity
              style={[s.smallDarkBtn, x.secondaryBtn, s.mt20]}
              disabled={!!busy}
              onPress={() => preview(song)}>
              <Text style={s.smallDarkBtnText}>
                {busy === 'preview'
                  ? 'Hazırlanıyor...'
                  : playing
                  ? 'Durdur'
                  : 'Önce dinle'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={s.primaryButton}
              disabled={!!busy}
              onPress={() => save(song)}>
              <Text style={s.primaryButtonText}>
                {busy === 'save' ? 'Ekleniyor...' : 'Şarkıyı ekle'}
              </Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </View>
  );
}
