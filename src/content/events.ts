/** Event and temptation rules. All prose is in src/i18n under the same ids. */
export type SeedKind = 'spy' | 'defector' | 'scandal' | 'invoice' | 'recording' | 'strings';
export type Outcome =
  | { k: 'trust' | 'maxTrust' | 'donations' | 'supporters' | 'corruption'; n: number }
  | { k: 'card'; id: string } | { k: 'choose' } | { k: 'leader' } | { k: 'remove' }
  | { k: 'seed'; id: SeedKind };
export interface Option { id: string; cost?: number; out: Outcome[] }
export interface EventDef { id: string; kind: 'event' | 'temptation'; source?: 'home' | 'abroad'; acts: number[]; options: Option[] }

const both = [0, 1];
export const EVENTS: EventDef[] = [
  { id: 'soup', kind: 'event', acts: both, options: [
    { id: 'eat', out: [{ k: 'trust', n: 5 }] }, { id: 'serve', out: [{ k: 'supporters', n: 12 }] }] },
  { id: 'tractor', kind: 'event', acts: [0], options: [
    { id: 'ride', out: [{ k: 'card', id: 'tractors' }, { k: 'trust', n: -3 }] }, { id: 'push', out: [{ k: 'supporters', n: 10 }] }] },
  { id: 'walkers', kind: 'event', acts: [0], options: [
    { id: 'walk', out: [{ k: 'trust', n: -2 }, { k: 'card', id: 'walker' }, { k: 'supporters', n: 8 }] }, { id: 'blisters', cost: 10, out: [{ k: 'supporters', n: 18 }] }] },
  { id: 'plenum', kind: 'event', acts: both, options: [
    { id: 'vote', out: [{ k: 'remove' }] }, { id: 'speak', out: [{ k: 'choose' }] }, { id: 'sleep', out: [{ k: 'trust', n: 4 }] }] },
  { id: 'counter', kind: 'event', acts: both, options: [
    { id: 'wait', out: [{ k: 'trust', n: -3 }, { k: 'maxTrust', n: 3 }] }, { id: 'form', out: [{ k: 'card', id: 'legalaid' }] }] },
  { id: 'pensionerbus', kind: 'event', acts: both, options: [
    { id: 'listen', out: [{ k: 'supporters', n: 15 }] }, { id: 'argue', out: [{ k: 'trust', n: -2 }, { k: 'card', id: 'factcheck' }] }] },
  { id: 'taxi', kind: 'event', acts: [1], options: [
    { id: 'ride', out: [{ k: 'card', id: 'taxi' }] }, { id: 'pay', cost: 15, out: [{ k: 'trust', n: 6 }] }] },
  { id: 'printer', kind: 'event', acts: both, options: [
    { id: 'print', cost: 12, out: [{ k: 'card', id: 'leaked' }] }, { id: 'zine', out: [{ k: 'supporters', n: 10 }] }] },
  { id: 'dog', kind: 'event', acts: both, options: [
    { id: 'adopt', out: [{ k: 'card', id: 'mascot' }, { k: 'supporters', n: 5 }] }, { id: 'feed', out: [{ k: 'trust', n: 3 }] }] },
  { id: 'vila', kind: 'event', acts: [1], options: [
    { id: 'drink', out: [{ k: 'trust', n: 8 }] }, { id: 'ask', out: [{ k: 'card', id: 'vila' }] }] },
  { id: 'grill', kind: 'event', acts: [0], options: [
    { id: 'debate', out: [{ k: 'supporters', n: 14 }, { k: 'trust', n: -1 }] }, { id: 'eat', cost: 8, out: [{ k: 'trust', n: 6 }] }] },
  { id: 'lift', kind: 'event', acts: [1], options: [
    { id: 'stairs', out: [{ k: 'trust', n: -2 }, { k: 'choose' }] }, { id: 'neighbour', out: [{ k: 'supporters', n: 10 }] }] },

  // ---- the home-grown offers
  { id: 'sandwich', kind: 'temptation', source: 'home', acts: both, options: [
    { id: 'take', out: [{ k: 'card', id: 'mobilisation' }, { k: 'corruption', n: 10 }, { k: 'seed', id: 'spy' }] },
    { id: 'refuse', out: [{ k: 'supporters', n: 14 }] }] },
  { id: 'job', kind: 'temptation', source: 'home', acts: both, options: [
    { id: 'take', out: [{ k: 'card', id: 'diploma' }, { k: 'donations', n: 40 }, { k: 'corruption', n: 15 }, { k: 'seed', id: 'recording' }] },
    { id: 'refuse', out: [{ k: 'supporters', n: 16 }] }] },
  { id: 'frontpage', kind: 'temptation', source: 'home', acts: both, options: [
    { id: 'take', out: [{ k: 'card', id: 'headline' }, { k: 'corruption', n: 12 }, { k: 'seed', id: 'scandal' }] },
    { id: 'refuse', out: [{ k: 'supporters', n: 14 }] }] },
  { id: 'gym', kind: 'temptation', source: 'home', acts: both, options: [
    { id: 'take', out: [{ k: 'card', id: 'bouncer' }, { k: 'corruption', n: 12 }, { k: 'seed', id: 'defector' }] },
    { id: 'refuse', out: [{ k: 'supporters', n: 14 }] }] },
  { id: 'kum', kind: 'temptation', source: 'home', acts: both, options: [
    { id: 'take', out: [{ k: 'donations', n: 80 }, { k: 'corruption', n: 14 }, { k: 'seed', id: 'invoice' }] },
    { id: 'half', out: [{ k: 'donations', n: 30 }, { k: 'corruption', n: 6 }] },
    { id: 'refuse', out: [{ k: 'supporters', n: 14 }] }] },

  // ---- and the imported ones
  { id: 'gas', kind: 'temptation', source: 'abroad', acts: both, options: [
    { id: 'take', out: [{ k: 'card', id: 'gasdeal' }, { k: 'trust', n: 10 }, { k: 'corruption', n: 12 }, { k: 'seed', id: 'strings' }] },
    { id: 'refuse', out: [{ k: 'supporters', n: 15 }] }] },
  { id: 'lithium', kind: 'temptation', source: 'abroad', acts: [0], options: [
    { id: 'take', out: [{ k: 'card', id: 'memorandum' }, { k: 'donations', n: 60 }, { k: 'corruption', n: 15 }, { k: 'seed', id: 'strings' }] },
    { id: 'refuse', out: [{ k: 'supporters', n: 18 }] }] },
  { id: 'highway', kind: 'temptation', source: 'abroad', acts: both, options: [
    { id: 'take', out: [{ k: 'card', id: 'turnkey' }, { k: 'corruption', n: 14 }, { k: 'seed', id: 'invoice' }, { k: 'seed', id: 'strings' }] },
    { id: 'refuse', out: [{ k: 'supporters', n: 15 }] }] },
  { id: 'hotel', kind: 'temptation', source: 'abroad', acts: [1], options: [
    { id: 'take', out: [{ k: 'donations', n: 100 }, { k: 'corruption', n: 16 }, { k: 'seed', id: 'strings' }] },
    { id: 'refuse', out: [{ k: 'supporters', n: 18 }] }] },
  { id: 'stability', kind: 'temptation', source: 'abroad', acts: [1], options: [
    { id: 'take', out: [{ k: 'card', id: 'partnership' }, { k: 'maxTrust', n: 4 }, { k: 'corruption', n: 12 }, { k: 'seed', id: 'strings' }] },
    { id: 'refuse', out: [{ k: 'supporters', n: 15 }] }] },
];
export const event = (id: string) => EVENTS.find(e => e.id === id)!;
