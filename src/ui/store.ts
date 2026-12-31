import { newMeta, type Meta, type Run } from '../run';

const RUN = 'smradus.run.v1', META = 'smradus.meta.v1';
export let canSave = true;
const read = <T>(k: string): T | null => {
  try { const s = localStorage.getItem(k); return s ? (JSON.parse(s) as T) : null; } catch { return null; }
};
const write = (k: string, v: unknown) => {
  try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { canSave = false; }
};
export const loadRun = (): Run | null => { const r = read<Run>(RUN); return r?.v === 1 ? r : null; };
export const loadMeta = (): Meta => ({ ...newMeta(), ...(read<Meta>(META) ?? {}) });
export const saveRun = (r: Run | null) => write(RUN, r);
export const saveMeta = (m: Meta) => write(META, m);
