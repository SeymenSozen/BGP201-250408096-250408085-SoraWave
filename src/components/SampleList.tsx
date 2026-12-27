import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  AppState,
  Easing,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { bandStyles as s } from '../screens/bandStyles';
import { describeError } from '../services/errors';
import {
  deleteSample,
  MAX_SAMPLES,
  formatLength,
  playSample,
  Sample,
  samplesSupported,
  stopSample,
  subscribeSamples,
} from '../services/samples';
import { socialStyles as x } from './socialStyles';

/** Grubun şarkıları; dokununca çalar, biri bitince sıradakine geçer. */
export default function SampleList({
  bandId,
  title = 'Şarkılar',
  onAdd,
}: {
  bandId: string;
  title?: string;
  /** Verilirse ekleme ve silme de gösterilir. */
  onAdd?: () => void;
}) {
  const [samples, setSamples] = useState<Sample[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const current = useRef<symbol | null>(null);
  const progress = useRef(new Animated.Value(0)).current;
  const latest = useRef<Sample[]>([]);
  latest.current = samples ?? [];

  useEffect(
    () =>
      subscribeSamples(bandId, setSamples, e => setError(describeError(e))),
    [bandId],
  );

  const stop = () => {
    current.current = null;
    setPlaying(null);
    stopSample();
  };

  // Ekrandan çıkınca veya uygulama arka plana geçince susar.
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'background' && current.current) {
        stop();
      }
    });
    return () => {
      sub.remove();
      if (current.current) {
        current.current = null;
        stopSample();
      }
    };
  }, []);

  const play = async (sample: Sample) => {
    const token = Symbol('calma');
    current.current = token;
    setPlaying(sample.id);
    progress.stopAnimation();
    progress.setValue(0);
    let next: Sample | undefined;
    try {
      const finished = await playSample(
        sample,
        () => current.current === token,
        () =>
          Animated.timing(progress, {
            toValue: 1,
            duration: sample.durationMs,
            easing: Easing.linear,
            useNativeDriver: false,
          }).start(),
      );
      if (finished) {
        const list = latest.current;
        next = list[list.findIndex(i => i.id === sample.id) + 1];
      }
    } catch (e) {
      Alert.alert('Çalınamadı', describeError(e));
    } finally {
      if (current.current === token) {
        if (next) {
          play(next);
        } else {
          current.current = null;
          setPlaying(null);
        }
      }
    }
  };

  const toggle = (sample: Sample) =>
    playing === sample.id ? stop() : play(sample);

  const remove = (sample: Sample) =>
    Alert.alert('Şarkıyı sil', `"${sample.title}" silinsin mi?`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () => {
          if (playing === sample.id) {
            stop();
          }
          deleteSample(sample.id).catch(e =>
            Alert.alert('Silinemedi', describeError(e)),
          );
        },
      },
    ]);

  if (!samplesSupported) {
    return null;
  }

  return (
    <>
      <View style={s.sectionHeader}>
        <Text style={s.sectionTitle}>{title}</Text>
      </View>
      {error ? <Text style={s.cardSub}>{error}</Text> : null}
      {samples?.length === 0 && (
        <Text style={s.cardSub}>
          {onAdd
            ? 'Bir şarkı ekle, dinleyiciler konsere gelmeden seni tanısın.'
            : 'Grup henüz şarkı eklemedi.'}
        </Text>
      )}
      {(samples ?? []).map(sample => {
        const active = playing === sample.id;
        return (
          <View key={sample.id} style={s.memberRow}>
            <TouchableOpacity
              style={[x.playButton, active && x.playButtonActive]}
              accessibilityRole="button"
              accessibilityLabel={`${sample.title}: ${
                active ? 'durdur' : 'dinle'
              }`}
              onPress={() => toggle(sample)}>
              {active ? (
                <View style={x.stopIcon} />
              ) : (
                <View style={x.playIcon} />
              )}
            </TouchableOpacity>
            <View style={s.memberInfo}>
              <Text style={s.memberName} numberOfLines={1}>
                {sample.title}
              </Text>
              {active ? (
                <View style={x.songTrack}>
                  <Animated.View
                    style={[
                      x.songProgress,
                      {
                        width: progress.interpolate({
                          inputRange: [0, 1],
                          outputRange: ['0%', '100%'],
                        }),
                      },
                    ]}
                  />
                </View>
              ) : (
                <Text style={s.memberInstrument}>
                  ♪ {formatLength(sample.durationMs)}
                </Text>
              )}
            </View>
            {onAdd && (
              <TouchableOpacity
                style={x.action}
                onPress={() => remove(sample)}>
                <Text style={x.dangerText}>Sil</Text>
              </TouchableOpacity>
            )}
          </View>
        );
      })}
      {onAdd && samples && samples.length < MAX_SAMPLES && (
        <TouchableOpacity style={[s.smallDarkBtn, s.mt14]} onPress={onAdd}>
          <Text style={s.smallDarkBtnText}>Şarkı ekle</Text>
        </TouchableOpacity>
      )}
    </>
  );
}
