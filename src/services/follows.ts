import firestore from '@react-native-firebase/firestore';

const follows = () => firestore().collection('follows');

export function subscribeFollowedBandIds(
  uid: string,
  onUpdate: (ids: Set<string>) => void,
  onError: (e: Error) => void,
) {
  return follows()
    .where('uid', '==', uid)
    .onSnapshot(
      snap => onUpdate(new Set(snap.docs.map(d => d.data().bandId as string))),
      onError,
    );
}

export async function setFollowing(
  uid: string,
  bandId: string,
  following: boolean,
): Promise<void> {
  const ref = follows().doc(`${uid}_${bandId}`);
  await firestore().runTransaction(async tx => {
    const current = await tx.get(ref);
    if (current.exists() === following) {
      return;
    }
    if (following) {
      tx.set(ref, { uid, bandId });
    } else {
      tx.delete(ref);
    }
    tx.update(firestore().collection('bands').doc(bandId), {
      followerCount: firestore.FieldValue.increment(following ? 1 : -1),
    });
  });
}
