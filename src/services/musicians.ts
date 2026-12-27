import firestore from '@react-native-firebase/firestore';
import { UserProfile } from './auth';
import { getUsername } from './bands';

/** Müzisyenin diğer kullanıcılara açık kartı (e-posta içermez). */
export interface MusicianCard {
  uid: string;
  username: string;
  instrument: string;
  city: string;
  bio: string;
  lookingForBand: boolean;
}

const musicians = () => firestore().collection('musicians');

export function subscribeMusicians(
  onUpdate: (list: MusicianCard[]) => void,
  onError: (e: Error) => void,
) {
  return musicians()
    .limit(100)
    .onSnapshot(
      snap =>
        onUpdate(
          snap.docs
            .map(d => d.data() as MusicianCard)
            .sort(
              (a, b) =>
                Number(b.lookingForBand) - Number(a.lookingForBand) ||
                a.username.localeCompare(b.username),
            ),
        ),
      onError,
    );
}

export function subscribeMusicianCard(
  uid: string,
  onUpdate: (card: MusicianCard | null) => void,
  onError: (e: Error) => void,
) {
  return musicians()
    .doc(uid)
    .onSnapshot(
      snap => onUpdate(snap.exists() ? (snap.data() as MusicianCard) : null),
      onError,
    );
}

export async function saveMusicianCard(
  profile: UserProfile,
  input: Omit<MusicianCard, 'uid' | 'username'>,
): Promise<void> {
  await musicians()
    .doc(profile.uid)
    .set({
      uid: profile.uid,
      username: getUsername(profile),
      instrument: input.instrument,
      city: input.city.trim(),
      bio: input.bio.trim(),
      lookingForBand: input.lookingForBand,
    });
}
