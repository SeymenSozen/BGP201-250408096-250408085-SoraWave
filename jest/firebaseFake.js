/**
 * Testler için bellekte çalışan küçük Firestore + Auth taklidi.
 * Uygulamanın kullandığı sorguları destekler; güvenlik kurallarını denetlemez.
 */
let docs = new Map(); // "koleksiyon/id" -> veri
let listeners = new Set();
let autoId = 0;
let currentUser = null;
let authListeners = new Set();
const passwords = new Map(); // e-posta -> { uid, password }

const fail = code => Object.assign(new Error(code), { code });
const isOp = v => v && typeof v === 'object' && '__op' in v;

function resolve(value, old) {
  if (!isOp(value)) {
    return value;
  }
  return value.__op === 'now' ? Date.now() : (old ?? 0) + value.by;
}

function write(path, data, base = {}) {
  const next = { ...base };
  Object.entries(data).forEach(([k, v]) => {
    next[k] = resolve(v, base[k]);
  });
  docs.set(path, next);
}

const notify = () => [...listeners].forEach(run => run());

function listen(read, onNext) {
  let last;
  const run = () => {
    const { key, snap } = read();
    if (key !== last) {
      last = key;
      onNext(snap);
    }
  };
  listeners.add(run);
  Promise.resolve().then(() => listeners.has(run) && run());
  return () => listeners.delete(run);
}

function docSnap(path) {
  const data = docs.get(path);
  return {
    id: path.split('/').pop(),
    ref: docRef(path),
    exists: () => data !== undefined,
    data: () => (data ? { ...data } : undefined),
  };
}

function applyUpdate(path, data) {
  if (!docs.has(path)) {
    throw fail('firestore/not-found');
  }
  write(path, data, docs.get(path));
}

function docRef(path) {
  const mutate = job => async () => {
    job();
    notify();
  };
  return {
    path,
    id: path.split('/').pop(),
    collection: name => query(`${path}/${name}`),
    get: async () => docSnap(path),
    set: data => mutate(() => write(path, data))(),
    update: data => mutate(() => applyUpdate(path, data))(),
    delete: mutate(() => docs.delete(path)),
    onSnapshot: next =>
      listen(
        () => ({
          key: JSON.stringify(docs.get(path)) ?? 'yok',
          snap: docSnap(path),
        }),
        next,
      ),
  };
}

const TESTS = {
  '==': (a, b) => a === b,
  '>=': (a, b) => a >= b,
  in: (a, b) => b.includes(a),
  'array-contains': (a, b) => Array.isArray(a) && a.includes(b),
};

function query(collection, steps = []) {
  const read = () => {
    const prefix = `${collection}/`;
    let list = [...docs.keys()].filter(
      p => p.startsWith(prefix) && !p.slice(prefix.length).includes('/'),
    );
    steps.forEach(step => {
      list = step(list);
    });
    const snaps = list.map(docSnap);
    return {
      key: JSON.stringify(list.map(p => [p, docs.get(p)])),
      snap: { docs: snaps, empty: snaps.length === 0, size: snaps.length },
    };
  };
  const chain = step => query(collection, [...steps, step]);
  return {
    doc: id => docRef(`${collection}/${id ?? `oto${++autoId}`}`),
    add: async data => {
      const ref = docRef(`${collection}/oto${++autoId}`);
      await ref.set(data);
      return ref;
    },
    where: (field, op, value) =>
      chain(l => l.filter(p => TESTS[op](docs.get(p)[field], value))),
    orderBy: (field, dir = 'asc') =>
      chain(l =>
        [...l].sort(
          (a, b) =>
            (docs.get(a)[field] - docs.get(b)[field]) *
            (dir === 'desc' ? -1 : 1),
        ),
      ),
    limit: n => chain(l => l.slice(0, n)),
    limitToLast: n => chain(l => l.slice(-n)),
    get: async () => read().snap,
    onSnapshot: next => listen(read, next),
  };
}

function writer() {
  const jobs = [];
  return {
    set: (ref, data) => jobs.push(() => write(ref.path, data)),
    update: (ref, data) => jobs.push(() => applyUpdate(ref.path, data)),
    delete: ref => jobs.push(() => docs.delete(ref.path)),
    commit: async () => {
      const backup = new Map(docs);
      try {
        jobs.forEach(job => job());
      } catch (e) {
        docs = backup;
        throw e;
      }
      notify();
    },
  };
}

const db = {
  collection: name => query(name),
  batch: writer,
  runTransaction: async job => {
    const tx = writer();
    const result = await job({ ...tx, get: ref => ref.get() });
    await tx.commit();
    return result;
  },
};

export const firestore = () => db;
firestore.FieldValue = {
  serverTimestamp: () => ({ __op: 'now' }),
  increment: by => ({ __op: 'inc', by }),
};

function signInAs(uid, email) {
  currentUser = {
    uid,
    email,
    updateProfile: async () => {},
    delete: async () => signInAs(null),
  };
  if (!uid) {
    currentUser = null;
  }
  authListeners.forEach(cb => cb(currentUser));
}

const authApi = {
  onAuthStateChanged: cb => {
    authListeners.add(cb);
    Promise.resolve().then(() => cb(currentUser));
    return () => authListeners.delete(cb);
  },
  createUserWithEmailAndPassword: async (email, password) => {
    if (passwords.has(email)) {
      throw fail('auth/email-already-in-use');
    }
    const uid = `uid${passwords.size + 1}`;
    passwords.set(email, { uid, password });
    signInAs(uid, email);
    return { user: currentUser };
  },
  signInWithEmailAndPassword: async (email, password) => {
    const found = passwords.get(email);
    if (!found || found.password !== password) {
      throw fail('auth/invalid-credential');
    }
    signInAs(found.uid, email);
  },
  signOut: async () => signInAs(null),
};

export const auth = () => authApi;

export const fake = {
  reset() {
    docs = new Map();
    listeners = new Set();
    authListeners = new Set();
    passwords.clear();
    currentUser = null;
  },
  seed: (path, data) => write(path, data),
  read: path => docs.get(path),
  signInAs,
};
