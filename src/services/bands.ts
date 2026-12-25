import firestore from '@react-native-firebase/firestore';
import { normalizeUsername, UserProfile, validateUsername } from './auth';

export interface BandMember {
  uid: string;
  username: string;
  instrument: string;
  role: 'founder' | 'member';
  joinedAt: number;
}

export interface Band {
  id: string;
  name: string;
  nameLower: string;
  genre: string;
  city: string;
  bio: string;
  ownerId: string;
  ownerUsername: string;
  memberIds: string[];
  members: BandMember[];
  followerCount?: number;
  photo?: string | null;
  createdAt?: any;
}

export interface BandRequest {
  id: string;
  bandId: string;
  bandName: string;
  bandGenre: string;
  type: 'join_request' | 'invite';
  fromUid: string;
  fromUsername: string;
  toUid: string;
  toUsername: string;
  instrument: string;
  message: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt?: any;
}

export function getUsername(profile: UserProfile): string {
  return profile.username || profile.displayName;
}

export function toEpochMs(ts: any): number {
  if (!ts) {
    return Date.now();
  }
  if (typeof ts.toMillis === 'function') {
    return ts.toMillis();
  }
  if (typeof ts === 'number') {
    return ts;
  }
  return 0;
}

function sortByNewest<T extends { createdAt?: any }>(items: T[]): T[] {
  return [...items].sort((a, b) => toEpochMs(b.createdAt) - toEpochMs(a.createdAt));
}

export async function createBand(
  profile: UserProfile,
  input: {
    name: string;
    genre: string;
    city: string;
    instrument: string;
    bio: string;
  },
): Promise<Band> {
  const name = input.name.trim();
  const genre = input.genre.trim();
  const city = input.city.trim();
  const instrument = input.instrument.trim() || 'Müzisyen';
  const bio = input.bio.trim();

  if (name.length < 2) {
    throw new Error('Grup adı en az 2 karakter olmalı.');
  }
  if (!genre) {
    throw new Error('Lütfen bir müzik türü seç veya yaz.');
  }

  const username = getUsername(profile);
  const now = Date.now();

  const founder: BandMember = {
    uid: profile.uid,
    username,
    instrument,
    role: 'founder',
    joinedAt: now,
  };

  const docData = {
    name,
    nameLower: name.toLocaleLowerCase('tr-TR').replace(/\u0307/g, ''),
    genre,
    city,
    bio,
    ownerId: profile.uid,
    ownerUsername: username,
    memberIds: [profile.uid],
    members: [founder],
    createdAt: firestore.FieldValue.serverTimestamp(),
  };

  const ref = await firestore().collection('bands').add(docData);
  return {
    id: ref.id,
    ...docData,
    createdAt: now,
  };
}

export function subscribeAllBands(
  onUpdate: (bands: Band[]) => void,
  onError?: (error: Error) => void,
) {
  return firestore()
    .collection('bands')
    .limit(100)
    .onSnapshot(
      snap => {
        const list: Band[] = snap.docs.map(doc => ({
          id: doc.id,
          ...(doc.data() as Omit<Band, 'id'>),
        }));
        onUpdate(sortByNewest(list));
      },
      err => onError?.(err),
    );
}

export function subscribeMyBands(
  uid: string,
  onUpdate: (bands: Band[]) => void,
  onError?: (error: Error) => void,
) {
  return firestore()
    .collection('bands')
    .where('memberIds', 'array-contains', uid)
    .onSnapshot(
      snap => {
        const list: Band[] = snap.docs.map(doc => ({
          id: doc.id,
          ...(doc.data() as Omit<Band, 'id'>),
        }));
        onUpdate(sortByNewest(list));
      },
      err => onError?.(err),
    );
}

export function subscribeBand(
  bandId: string,
  onUpdate: (band: Band | null) => void,
  onError?: (error: Error) => void,
) {
  return firestore()
    .collection('bands')
    .doc(bandId)
    .onSnapshot(
      snap => {
        if (!snap.exists()) {
          onUpdate(null);
          return;
        }
        onUpdate({
          id: snap.id,
          ...(snap.data() as Omit<Band, 'id'>),
        });
      },
      err => onError?.(err),
    );
}

export function subscribeBandRequests(
  bandId: string,
  onUpdate: (requests: BandRequest[]) => void,
  onError?: (error: Error) => void,
) {
  return firestore()
    .collection('bandRequests')
    .where('bandId', '==', bandId)
    .onSnapshot(
      snap => {
        const list: BandRequest[] = snap.docs
          .map(doc => ({
            id: doc.id,
            ...(doc.data() as Omit<BandRequest, 'id'>),
          }))
          .filter(r => r.status === 'pending');
        onUpdate(sortByNewest(list));
      },
      err => onError?.(err),
    );
}

export function subscribeUserPendingRequests(
  uid: string,
  onUpdate: (
    incomingInvites: BandRequest[],
    outgoingRequests: BandRequest[],
    joinRequests: BandRequest[],
  ) => void,
  onError?: (error: Error) => void,
) {
  let incoming: BandRequest[] = [];
  let outgoing: BandRequest[] = [];

  const emit = () => {
    onUpdate(
      sortByNewest(incoming.filter(r => r.type === 'invite')),
      sortByNewest(outgoing),
      incoming.filter(r => r.type === 'join_request'),
    );
  };

  const unsubIncoming = firestore()
    .collection('bandRequests')
    .where('toUid', '==', uid)
    .onSnapshot(
      snap => {
        incoming = snap.docs
          .map(doc => ({
            id: doc.id,
            ...(doc.data() as Omit<BandRequest, 'id'>),
          }))
          .filter(r => r.status === 'pending');
        emit();
      },
      err => onError?.(err),
    );

  const unsubOutgoing = firestore()
    .collection('bandRequests')
    .where('fromUid', '==', uid)
    .onSnapshot(
      snap => {
        outgoing = snap.docs
          .map(doc => ({
            id: doc.id,
            ...(doc.data() as Omit<BandRequest, 'id'>),
          }))
          .filter(r => r.status === 'pending' && r.type === 'join_request');
        emit();
      },
      err => onError?.(err),
    );

  return () => {
    unsubIncoming();
    unsubOutgoing();
  };
}

/**
 * Belge kimliği grup, katılacak kişinin uid'si ve türden oluşur: kişi başına
 * tek istek olur ve güvenlik kuralları üyeliği bu belgeden doğrular.
 * Zaten bekleyen bir istek varsa false döner.
 */
async function openRequest(
  joiningUid: string,
  data: Omit<BandRequest, 'id' | 'status' | 'createdAt'>,
): Promise<boolean> {
  const ref = firestore()
    .collection('bandRequests')
    .doc(`${data.bandId}_${joiningUid}_${data.type}`);
  const current = await ref.get();
  if (current.exists()) {
    if ((current.data() as BandRequest).status === 'pending') {
      return false;
    }
    // Yanıtlanmış eski istek, yenisine yer açmak için silinir.
    await ref.delete();
  }
  await ref.set({
    ...data,
    status: 'pending',
    createdAt: firestore.FieldValue.serverTimestamp(),
  });
  return true;
}

export async function sendJoinRequest(
  profile: UserProfile,
  band: Band,
  instrument: string,
  message: string,
): Promise<void> {
  if (band.memberIds?.includes(profile.uid)) {
    throw new Error('Zaten bu grubun üyesisin.');
  }

  const username = getUsername(profile);
  const opened = await openRequest(profile.uid, {
    bandId: band.id,
    bandName: band.name,
    bandGenre: band.genre,
    type: 'join_request',
    fromUid: profile.uid,
    fromUsername: username,
    toUid: band.ownerId,
    toUsername: band.ownerUsername,
    instrument: instrument.trim() || 'Müzisyen',
    message: message.trim(),
  });
  if (!opened) {
    throw new Error('Bu gruba zaten bekleyen bir katılım isteğin var.');
  }
}

export async function inviteMusicianToBand(
  inviter: UserProfile,
  band: Band,
  rawTargetUsername: string,
  instrument: string,
): Promise<string> {
  const targetUsername = normalizeUsername(rawTargetUsername);
  if (!targetUsername) {
    throw new Error('Davet edilecek müzisyenin kullanıcı adını yaz.');
  }
  const usernameErr = validateUsername(targetUsername);
  if (usernameErr) {
    throw new Error(usernameErr);
  }

  const usernameSnap = await firestore()
    .collection('usernames')
    .doc(targetUsername)
    .get();

  if (!usernameSnap.exists()) {
    throw new Error(`@${targetUsername} kullanıcısı bulunamadı.`);
  }

  const targetUid = (usernameSnap.data() as { uid?: string })?.uid;
  if (!targetUid) {
    throw new Error(`@${targetUsername} kullanıcısı bulunamadı.`);
  }

  const userSnap = await firestore().collection('users').doc(targetUid).get();
  if (!userSnap.exists()) {
    throw new Error(`@${targetUsername} profili bulunamadı.`);
  }

  const targetUser = userSnap.data() as UserProfile;
  if (targetUser.role !== 'musician') {
    throw new Error(
      `@${targetUsername} bir dinleyici hesabı. Sadece müzisyenler gruba davet edilebilir.`,
    );
  }

  if (band.memberIds?.includes(targetUid)) {
    throw new Error(`@${targetUsername} zaten bu grubun üyesi.`);
  }

  const inviterUsername = getUsername(inviter);
  const opened = await openRequest(targetUid, {
    bandId: band.id,
    bandName: band.name,
    bandGenre: band.genre,
    type: 'invite',
    fromUid: inviter.uid,
    fromUsername: inviterUsername,
    toUid: targetUid,
    toUsername: targetUsername,
    instrument: instrument.trim() || 'Üye',
    message: `${inviterUsername} seni ${band.name} grubuna davet etti.`,
  });
  if (!opened) {
    throw new Error(`@${targetUsername} için zaten bekleyen bir davet var.`);
  }

  return targetUsername;
}

export async function respondToBandRequest(
  requestId: string,
  accept: boolean,
  instrumentOverride?: string,
): Promise<void> {
  const reqRef = firestore().collection('bandRequests').doc(requestId);

  await firestore().runTransaction(async tx => {
    const reqSnap = await tx.get(reqRef);
    if (!reqSnap.exists()) {
      throw new Error('İstek bulunamadı.');
    }

    const req = reqSnap.data() as BandRequest;
    if (req.status !== 'pending') {
      throw new Error('Bu istek zaten yanıtlanmış.');
    }

    if (!accept) {
      tx.update(reqRef, { status: 'rejected' });
      return;
    }

    const bandRef = firestore().collection('bands').doc(req.bandId);
    const bandSnap = await tx.get(bandRef);
    if (!bandSnap.exists()) {
      tx.update(reqRef, { status: 'rejected' });
      throw new Error('Grup artık mevcut değil.');
    }

    const band = bandSnap.data() as Omit<Band, 'id'>;
    const joiningUid = req.type === 'join_request' ? req.fromUid : req.toUid;
    const joiningUsername =
      req.type === 'join_request' ? req.fromUsername : req.toUsername;
    const instrument =
      instrumentOverride?.trim() || req.instrument?.trim() || 'Üye';

    if (!band.memberIds?.includes(joiningUid)) {
      const newMember: BandMember = {
        uid: joiningUid,
        username: joiningUsername,
        instrument,
        role: 'member',
        joinedAt: Date.now(),
      };
      tx.update(bandRef, {
        memberIds: [...(band.memberIds || []), joiningUid],
        members: [...(band.members || []), newMember],
      });
    }

    tx.update(reqRef, { status: 'accepted' });
  });
}

export async function cancelBandRequest(requestId: string): Promise<void> {
  await firestore().collection('bandRequests').doc(requestId).delete();
}

export async function leaveBand(bandId: string, uid: string): Promise<void> {
  const bandRef = firestore().collection('bands').doc(bandId);
  await firestore().runTransaction(async tx => {
    const snap = await tx.get(bandRef);
    if (!snap.exists()) {
      return;
    }
    const band = snap.data() as Omit<Band, 'id'>;
    if (band.ownerId === uid) {
      throw new Error('Grup kurucusu gruptan ayrılamaz.');
    }
    tx.update(bandRef, {
      memberIds: (band.memberIds || []).filter(id => id !== uid),
      members: (band.members || []).filter(m => m.uid !== uid),
    });
  });
}

export function setBandPhoto(bandId: string, photo: string | null) {
  return firestore().collection('bands').doc(bandId).update({ photo });
}

export async function removeBandMember(
  bandId: string,
  ownerUid: string,
  targetUid: string,
): Promise<void> {
  if (ownerUid === targetUid) {
    throw new Error('Kurucu kendini çıkaramaz.');
  }
  const bandRef = firestore().collection('bands').doc(bandId);
  await firestore().runTransaction(async tx => {
    const snap = await tx.get(bandRef);
    if (!snap.exists()) {
      return;
    }
    const band = snap.data() as Omit<Band, 'id'>;
    if (band.ownerId !== ownerUid) {
      throw new Error('Sadece grup kurucusu üye çıkarabilir.');
    }
    tx.update(bandRef, {
      memberIds: (band.memberIds || []).filter(id => id !== targetUid),
      members: (band.members || []).filter(m => m.uid !== targetUid),
    });
  });
}
