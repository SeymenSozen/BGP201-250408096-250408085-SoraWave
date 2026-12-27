import firestore from '@react-native-firebase/firestore';
import { UserProfile } from './auth';
import { Band, getUsername, toEpochMs } from './bands';

export interface Post {
  id: string;
  bandId: string;
  bandName: string;
  authorUid: string;
  authorUsername: string;
  text: string;
  image: string | null;
  eventId: string | null;
  eventTitle: string | null;
  likeCount: number;
  commentCount: number;
  createdAt?: any;
}

export interface Comment {
  id: string;
  uid: string;
  username: string;
  text: string;
  createdAt?: any;
}

const FEED_LIMIT = 30;
// Firestore "in" sorgusunun üst sınırı.
const IN_LIMIT = 30;

const posts = () => firestore().collection('posts');
const likes = () => firestore().collection('postLikes');

function toPost(doc: any): Post {
  return { id: doc.id, ...doc.data() };
}

export async function createPost(
  profile: UserProfile,
  band: Band,
  input: {
    text: string;
    image: string | null;
    event: { id: string; title: string } | null;
  },
): Promise<void> {
  const text = input.text.trim();
  if (!text && !input.image) {
    throw new Error('Bir şeyler yaz veya görsel ekle.');
  }
  await posts().add({
    bandId: band.id,
    bandName: band.name,
    authorUid: profile.uid,
    authorUsername: getUsername(profile),
    text,
    image: input.image,
    eventId: input.event?.id ?? null,
    eventTitle: input.event?.title ?? null,
    likeCount: 0,
    commentCount: 0,
    createdAt: firestore.FieldValue.serverTimestamp(),
  });
}

export function subscribeFeed(
  onUpdate: (list: Post[]) => void,
  onError: (e: Error) => void,
) {
  return posts()
    .orderBy('createdAt', 'desc')
    .limit(FEED_LIMIT)
    .onSnapshot(snap => onUpdate(snap.docs.map(toPost)), onError);
}

export function subscribePostsOfBands(
  bandIds: string[],
  onUpdate: (list: Post[]) => void,
  onError: (e: Error) => void,
) {
  if (bandIds.length === 0) {
    onUpdate([]);
    return () => {};
  }
  const chunks: string[][] = [];
  for (let i = 0; i < bandIds.length; i += IN_LIMIT) {
    chunks.push(bandIds.slice(i, i + IN_LIMIT));
  }
  const results: (Post[] | null)[] = chunks.map(() => null);
  const unsubs = chunks.map((chunk, i) =>
    posts()
      .where('bandId', 'in', chunk)
      .orderBy('createdAt', 'desc')
      .limit(FEED_LIMIT)
      .onSnapshot(snap => {
        results[i] = snap.docs.map(toPost);
        if (results.every(Boolean)) {
          onUpdate(
            (results as Post[][])
              .flat()
              .sort((a, b) => toEpochMs(b.createdAt) - toEpochMs(a.createdAt))
              .slice(0, FEED_LIMIT),
          );
        }
      }, onError),
  );
  return () => unsubs.forEach(unsub => unsub());
}

export function subscribePost(
  postId: string,
  onUpdate: (post: Post | null) => void,
  onError: (e: Error) => void,
) {
  return posts()
    .doc(postId)
    .onSnapshot(
      snap => onUpdate(snap.exists() ? toPost(snap) : null),
      onError,
    );
}

export function deletePost(postId: string) {
  return posts().doc(postId).delete();
}

export function subscribeMyLikedPostIds(
  uid: string,
  onUpdate: (ids: Set<string>) => void,
  onError: (e: Error) => void,
) {
  return likes()
    .where('uid', '==', uid)
    .onSnapshot(
      snap => onUpdate(new Set(snap.docs.map(d => d.data().postId as string))),
      onError,
    );
}

export async function setLiked(
  uid: string,
  postId: string,
  liked: boolean,
): Promise<void> {
  const ref = likes().doc(`${postId}_${uid}`);
  await firestore().runTransaction(async tx => {
    const current = await tx.get(ref);
    if (current.exists() === liked) {
      return;
    }
    if (liked) {
      tx.set(ref, { postId, uid });
    } else {
      tx.delete(ref);
    }
    tx.update(posts().doc(postId), {
      likeCount: firestore.FieldValue.increment(liked ? 1 : -1),
    });
  });
}

export function subscribeComments(
  postId: string,
  onUpdate: (list: Comment[]) => void,
  onError: (e: Error) => void,
) {
  return posts()
    .doc(postId)
    .collection('comments')
    .orderBy('createdAt', 'asc')
    .limitToLast(100)
    .onSnapshot(
      snap =>
        onUpdate(
          snap.docs.map(d => ({ id: d.id, ...(d.data() as Omit<Comment, 'id'>) })),
        ),
      onError,
    );
}

export async function addComment(
  profile: UserProfile,
  postId: string,
  rawText: string,
): Promise<void> {
  const text = rawText.trim();
  if (!text) {
    return;
  }
  const postRef = posts().doc(postId);
  const batch = firestore().batch();
  batch.set(postRef.collection('comments').doc(), {
    uid: profile.uid,
    username: getUsername(profile),
    text,
    createdAt: firestore.FieldValue.serverTimestamp(),
  });
  batch.update(postRef, { commentCount: firestore.FieldValue.increment(1) });
  await batch.commit();
}

export async function deleteComment(
  postId: string,
  commentId: string,
): Promise<void> {
  const postRef = posts().doc(postId);
  const batch = firestore().batch();
  batch.delete(postRef.collection('comments').doc(commentId));
  batch.update(postRef, { commentCount: firestore.FieldValue.increment(-1) });
  await batch.commit();
}
