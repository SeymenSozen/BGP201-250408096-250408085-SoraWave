import { NativeModules, Platform } from 'react-native';
import firestore from '@react-native-firebase/firestore';
import { UserProfile } from './auth';
import { Band } from './bands';

/** Grubun dinleyicilere tanıttığı kısa müzik parçası. */
export interface Sample {
  id: string;
  bandId: string;
  title: string;
  durationMs: number;
  /** Aynı yuvaya yeni örnek yüklenince önbelleği geçersiz kılar. */
  version: number;
}

export interface PickedSong {
  uri: string;
  name: string;
  durationMs: number;
}

export interface SampleAudio {
  audio: string;
  durationMs: number;
}

export const MAX_SAMPLES = 3;
export const SAMPLE_MS = 30_000;
// Firestore belge sınırı 1 MiB.
const MAX_AUDIO_CHARS = 900_000;

const native = NativeModules.SoraSample as
  | {
      pickSong(): Promise<PickedSong | null>;
      makeSample(
        uri: string,
        startMs: number,
        lengthMs: number,
      ): Promise<SampleAudio>;
      isCached(key: string): Promise<boolean>;
      play(key: string, audio: string | null): Promise<boolean>;
      stop(): void;
    }
  | undefined;

export const samplesSupported = Platform.OS === 'android' && !!native;

export function formatLength(ms: number): string {
  const sec = Math.round(ms / 1000);
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

const samples = () => firestore().collection('samples');
// Ses ayrı belgede durur; liste açılırken indirilmez.
const audios = () => firestore().collection('sampleAudio');

function requireNative() {
  if (!native) {
    throw new Error('Şarkılar bu cihazda çalınamıyor.');
  }
  return native;
}

export const pickSong = async () => requireNative().pickSong();

export const makeSample = async (uri: string, startMs: number) =>
  requireNative().makeSample(uri, startMs, SAMPLE_MS);

// Her durdurmada artar; o sırada inen şarkı sonradan çalmaya başlamaz.
let stops = 0;

export function stopSample() {
  stops++;
  native?.stop();
}

export function subscribeSamples(
  bandId: string,
  onUpdate: (list: Sample[]) => void,
  onError: (e: Error) => void,
) {
  return samples()
    .where('bandId', '==', bandId)
    .onSnapshot(
      snap =>
        onUpdate(
          snap.docs
            .map(d => ({ ...(d.data() as Omit<Sample, 'id'>), id: d.id }))
            .sort((a, b) => a.version - b.version),
        ),
      onError,
    );
}

export async function addSample(
  profile: UserProfile,
  band: Band,
  rawTitle: string,
  sample: SampleAudio,
): Promise<void> {
  const title = rawTitle.trim();
  if (!title) {
    throw new Error('Şarkının adını yaz.');
  }
  if (sample.audio.length > MAX_AUDIO_CHARS) {
    throw new Error('Şarkı çok büyük oldu. Başka bir dosya dene.');
  }
  const taken = await samples().where('bandId', '==', band.id).get();
  const used = new Set(taken.docs.map(d => d.id));
  const id = Array.from(
    { length: MAX_SAMPLES },
    (_, i) => `${band.id}_${i + 1}`,
  ).find(slot => !used.has(slot));
  if (!id) {
    throw new Error(`En fazla ${MAX_SAMPLES} şarkı ekleyebilirsin.`);
  }
  const batch = firestore().batch();
  batch.set(samples().doc(id), {
    bandId: band.id,
    title,
    durationMs: sample.durationMs,
    version: Date.now(),
    createdBy: profile.uid,
  });
  batch.set(audios().doc(id), { bandId: band.id, audio: sample.audio });
  await batch.commit();
}

export async function deleteSample(id: string): Promise<void> {
  const batch = firestore().batch();
  batch.delete(samples().doc(id));
  batch.delete(audios().doc(id));
  await batch.commit();
}

/** Şarkı sonuna kadar çalarsa true döner. Ses telefona bir kez indirilir. */
export async function playSample(
  sample: Sample,
  shouldPlay: () => boolean,
  onStart?: () => void,
): Promise<boolean> {
  const player = requireNative();
  const stopsBefore = stops;
  const key = `${sample.id}_${sample.version}`;
  let audio: string | null = null;
  if (!(await player.isCached(key))) {
    const snap = await audios().doc(sample.id).get();
    audio = (snap.data() as { audio?: string } | undefined)?.audio ?? null;
    if (!audio) {
      throw new Error('Bu şarkı artık yok.');
    }
  }
  // İndirme sürerken kullanıcı durdurmuş veya ekrandan çıkmış olabilir.
  if (!shouldPlay() || stops !== stopsBefore) {
    return false;
  }
  onStart?.();
  return player.play(key, audio);
}

export function playPreview(sample: SampleAudio): Promise<boolean> {
  return requireNative().play('onizleme', sample.audio);
}
