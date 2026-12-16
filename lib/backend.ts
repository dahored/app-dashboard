import type { Col, FirebaseConfig } from './types';

export type Op =
  | { type: 'set'; col: Col; id: string; data: Record<string, unknown> }
  | { type: 'update'; col: Col; id: string; data: Record<string, unknown> }
  | { type: 'delete'; col: Col; id: string };

export type Row = { id: string } & Record<string, unknown>;

export interface Backend {
  subscribe(col: Col, cb: (rows: Row[]) => void): () => void;
  write(ops: Op[]): Promise<void>;
}

/* ---------- Modo local: localStorage, para probar sin Firebase ---------- */

const LOCAL_KEY = 'app-dashboard:v1';

export function createLocalBackend(): Backend {
  type State = Record<Col, Record<string, Record<string, unknown>>>;
  let state: State = { spaces: {}, sections: {}, links: {} };
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) state = { ...state, ...JSON.parse(raw) };
  } catch {}
  const subs: Record<Col, Set<(rows: Row[]) => void>> = {
    spaces: new Set(),
    sections: new Set(),
    links: new Set(),
  };
  const rows = (col: Col): Row[] => Object.entries(state[col]).map(([id, d]) => ({ ...d, id }));
  const emit = (col: Col) => subs[col].forEach((cb) => cb(rows(col)));

  return {
    subscribe(col, cb) {
      subs[col].add(cb);
      cb(rows(col));
      return () => subs[col].delete(cb);
    },
    async write(ops) {
      const touched = new Set<Col>();
      for (const op of ops) {
        touched.add(op.col);
        const table = { ...state[op.col] };
        if (op.type === 'delete') delete table[op.id];
        else if (op.type === 'set') table[op.id] = op.data;
        else if (table[op.id]) table[op.id] = { ...table[op.id], ...op.data };
        state = { ...state, [op.col]: table };
      }
      try {
        localStorage.setItem(LOCAL_KEY, JSON.stringify(state));
      } catch {}
      touched.forEach(emit);
    },
  };
}

/* ---------- Firebase: Firestore en users/{uid}/{coleccion} ---------- */

export async function createFirestoreBackend(config: FirebaseConfig, userId: string): Promise<Backend> {
  const { getDb } = await import('./firebase');
  const fs = await import('firebase/firestore');
  const db = getDb(config);
  const ref = (col: Col, id: string) => fs.doc(db, 'users', userId, col, id);

  return {
    subscribe(col, cb) {
      return fs.onSnapshot(fs.collection(db, 'users', userId, col), (snap) => {
        cb(snap.docs.map((d) => ({ ...d.data(), id: d.id })));
      });
    },
    async write(ops) {
      for (let i = 0; i < ops.length; i += 400) {
        const batch = fs.writeBatch(db);
        for (const op of ops.slice(i, i + 400)) {
          if (op.type === 'delete') batch.delete(ref(op.col, op.id));
          else if (op.type === 'set') batch.set(ref(op.col, op.id), op.data);
          else batch.update(ref(op.col, op.id), op.data);
        }
        await batch.commit();
      }
    },
  };
}
