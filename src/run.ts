import { CARDS, FOREIGN_CORRUPT, HOME_CORRUPT, LEADERS, REWARDS, STARTER } from './content/cards';
import { enemy, ENEMIES, TOURNAMENT, type EnemyDef } from './content/enemies';
import { event, EVENTS, type EventDef, type Outcome, type SeedKind } from './content/events';
import { ACTS } from './content/maps';
import { newBattle } from './engine/battle';
import { pick, rand, randInt, sample, shuffle } from './engine/rng';
import type { BattleMods, State } from './engine/types';

export type NodeType = 'battle' | 'elite' | 'event' | 'temptation' | 'shop' | 'plenum' | 'solemn' | 'boss';
export interface MapNode { id: number; row: number; x: number; y: number; place: string; type: NodeType; ref?: string; next: number[] }
export interface Seed { id: SeedKind; fuse: number }
export type CheatId = 'phantoms' | 'blackout' | 'buses' | 'queues';
export interface ShopItem { id: string; price: number; sold: boolean; corrupt?: boolean }
export type Screen =
  | { s: 'map' } | { s: 'battle'; enemy: string; kind: EnemyDef['kind']; revealed: SeedKind[] }
  | { s: 'reward'; cards: string[]; leaders: string[]; donations: number; supporters: number; boss: boolean }
  | { s: 'event'; id: string; result: Notice[] | null } | { s: 'choose'; cards: string[]; then: Screen }
  | { s: 'remove'; then: Screen } | { s: 'shop'; items: ShopItem[]; healed: boolean; removed: boolean }
  | { s: 'plenum'; result: Notice[] | null } | { s: 'solemn'; id: string }
  | { s: 'bracket'; cheats: { id: CheatId; blocked: boolean }[] }
  | { s: 'end'; won: boolean };
/** Something to tell the player; the UI turns it into words. */
export interface Notice { k: string; n?: number; id?: string }

export interface Run {
  v: 1; rng: number; act: number; map: MapNode[]; at: number | null; path: number[];
  trust: number; maxTrust: number; donations: number; supporters: number; corruption: number;
  deck: string[]; bench: string[]; seeds: Seed[]; wins: number; round: number; mutation: number; pool: string[];
  screen: Screen; battle: State | null; seenEvents: string[]; tutorial: boolean; strings: number;
  stats: { battles: number; refused: number; taken: number; exposed: number };
}
export interface Meta {
  v: 1; wins: number; runs: number; tier: number; maxMutation: number; journal: Record<string, number>;
  tutorialDone: boolean; endings: string[]; muted: boolean;
}
export const newMeta = (): Meta =>
  ({ v: 1, wins: 0, runs: 0, tier: 0, maxMutation: 0, journal: {}, tutorialDone: false, endings: [], muted: false });

export const MAX_DECK = 100, MIN_DECK = 8, MAX_LEADERS = 6, COPIES = 3, MONITORS = 15, JOURNAL_LINES = 6;

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
export const isTainted = (r: Run) => r.corruption >= 25;

// ---------------------------------------------------------------- the map

export function buildMap(r: Run, act: number): MapNode[] {
  const rows = ACTS[act], nodes: MapNode[] = [], byRow: MapNode[][] = [];
  const stops = rows.filter(x => 'places' in x).length;
  let stop = 0;
  rows.forEach((row, i) => {
    const line: MapNode[] = [];
    if ('solemn' in row) {
      line.push({ id: nodes.length, row: i, x: row.at.x, y: row.at.y, place: row.at.id, type: 'solemn', ref: row.solemn, next: [] });
    } else {
      const last = stop === stops - 1;
      let types: NodeType[];
      if (last) types = ['boss'];
      else if (stop === 0) types = ['battle', 'battle', 'battle'];
      else if (stop === stops - 2) types = shuffle(r, ['plenum', 'shop', 'plenum']);
      else if (stop === 2) types = shuffle(r, ['event', 'temptation', 'battle']);
      else if (stop === 4) types = shuffle(r, ['plenum', 'shop', 'elite']);
      else if (stop % 2) types = shuffle(r, ['battle', 'battle', rand(r) < 0.5 ? 'event' : 'temptation']);
      else types = shuffle(r, ['battle', 'elite', 'event']);
      row.places.forEach((pl, k) => line.push({ id: nodes.length + k, row: i, x: pl.x, y: pl.y, place: pl.id, type: types[k], next: [] }));
      stop++;
    }
    nodes.push(...line); byRow.push(line);
  });
  for (let i = 0; i < byRow.length - 1; i++) {
    const a = byRow[i], b = byRow[i + 1];
    if (a.length === 1 || b.length === 1) { a.forEach(n => (n.next = b.map(m => m.id))); continue; }
    a.forEach((n, k) => {
      n.next = [b[k].id];
      const alt = k + (rand(r) < 0.5 ? -1 : 1);
      if (b[alt]) n.next.push(b[alt].id); else if (b[1] && k !== 1) n.next.push(b[1].id);
    });
  }
  return nodes;
}
export function reachable(r: Run): number[] {
  if (r.screen.s !== 'map') return [];
  return r.at === null ? r.map.filter(n => n.row === 0).map(n => n.id) : r.map[r.at].next;
}

// ---------------------------------------------------------------- starting

export function newRun(seed: number, meta: Meta, mutation = 0): Run {
  const r: Run = {
    v: 1, rng: seed | 0, act: 0, map: [], at: null, path: [], trust: 20, maxTrust: 20, donations: 20, supporters: 20, corruption: 0,
    deck: [...STARTER], bench: [], seeds: [], wins: 0, round: 0, mutation,
    pool: REWARDS.filter(id => (CARDS[id].tier ?? 0) <= meta.tier),
    screen: { s: 'map' }, battle: null, seenEvents: [], tutorial: !meta.tutorialDone, strings: 0,
    stats: { battles: 0, refused: 0, taken: 0, exposed: 0 },
  };
  if (mutation >= 3) { r.trust = r.maxTrust = 18; }
  r.map = buildMap(r, 0);
  if (r.tutorial) startBattle(r, 'tutorial');
  return r;
}

export function enter(r: Run, id: number) {
  if (!reachable(r).includes(id)) return;
  const n = r.map[id];
  r.at = id; r.path.push(id);
  switch (n.type) {
    case 'battle': case 'elite': startBattle(r, pickEnemy(r, n.type)); break;
    case 'boss': startBattle(r, r.act === 0 ? 'ogre' : 'editor'); break;
    case 'event': case 'temptation': openEvent(r, n.type); break;
    case 'shop': r.screen = { s: 'shop', items: stock(r), healed: false, removed: false }; break;
    case 'plenum': r.screen = { s: 'plenum', result: null }; break;
    case 'solemn': r.screen = { s: 'solemn', id: n.ref! }; break;
  }
}
function pickEnemy(r: Run, kind: 'battle' | 'elite'): string {
  const all = ENEMIES.filter(e => e.act === r.act && e.kind === kind);
  const fresh = all.filter(e => !r.seenEvents.includes(e.id));
  const e = pick(r, fresh.length ? fresh : all);
  r.seenEvents.push(e.id);
  return e.id;
}
function openEvent(r: Run, kind: 'event' | 'temptation') {
  // Past 25 corruption, word gets around that you take meetings.
  if (kind === 'event' && r.corruption >= 25 && rand(r) < 0.35) kind = 'temptation';
  const all = EVENTS.filter(e => e.kind === kind && e.acts.includes(r.act));
  let fresh = all.filter(e => !r.seenEvents.includes(e.id));
  if (kind === 'temptation' && fresh.length) {
    // Alternate between offers from home and from abroad.
    const homes = r.seenEvents.filter(id => EVENTS.some(e => e.id === id && e.source === 'home')).length;
    const abroad = r.seenEvents.filter(id => EVENTS.some(e => e.id === id && e.source === 'abroad')).length;
    const want = homes > abroad ? 'abroad' : abroad > homes ? 'home' : null;
    const f = want ? fresh.filter(e => e.source === want) : fresh;
    if (f.length) fresh = f;
  }
  const e: EventDef = pick(r, fresh.length ? fresh : all);
  r.seenEvents.push(e.id);
  r.screen = { s: 'event', id: e.id, result: null };
}

// ---------------------------------------------------------------- battles

export function enemyStats(r: Run, id: string) {
  const e = enemy(id), m = e.kind === 'tutorial' ? 0 : r.mutation;
  return { grip: e.grip + (e.kind === 'battle' ? m : m * 2), monopoly: Math.min(5, e.monopoly + (m >= 2 && e.kind !== 'battle' ? 1 : 0)) };
}
const HENCHMAN: Record<string, string> = { vampir: 'phantom', vukodlak: 'pup', drekavac: 'paparazzo', psoglav: 'bused', swine: 'piglet', ogre: 'piglet', azdaja: 'scales' };

export function startBattle(r: Run, id: string, extra: BattleMods = {}, extraStats = { grip: 0, monopoly: 0 }) {
  const e = enemy(id), st = enemyStats(r, id), mods: BattleMods = { ...extra, enemyUnits: [...(extra.enemyUnits ?? [])] };
  const revealed: SeedKind[] = [];
  if (e.kind !== 'tutorial') {
    if (r.mutation >= 4) mods.enemyUnits!.push(HENCHMAN[e.look]);
    if (r.mutation >= 5) mods.enemyShield = true;
    r.seeds.forEach(s => s.fuse--);
    const due = r.seeds.filter(s => s.fuse <= 0);
    r.seeds = r.seeds.filter(s => s.fuse > 0);
    for (const s of due) { revealed.push(s.id); fireSeed(r, s.id, mods); }
    if (r.corruption >= 75) r.supporters = Math.floor(r.supporters * 0.92);
  }
  r.screen = { s: 'battle', enemy: id, kind: e.kind, revealed };
  r.battle = newBattle({
    seed: randInt(r, 2 ** 31), deck: r.deck, trust: r.trust, maxTrust: r.maxTrust, mods,
    enemy: { id, passive: e.passive, deck: e.deck, lag: e.lag, grip: st.grip + extraStats.grip, monopoly: Math.min(5, st.monopoly + extraStats.monopoly) },
  });
  if (e.kind === 'tutorial') r.battle.token = 0;
  r.stats.battles++;
}
function fireSeed(r: Run, id: SeedKind, m: BattleMods) {
  switch (id) {
    case 'spy': m.enemyShield = true; m.enemyUnits!.push('bused', 'bused'); break;
    case 'defector': m.defector = true; break;
    case 'scandal': m.scandals = (m.scandals ?? 0) + 3; break;
    case 'invoice': r.donations = Math.floor(r.donations / 2); break;
    case 'recording': r.supporters = Math.floor(r.supporters * 0.65); break;
    // Foreign friends never leave: every later donation is taxed, and the finale costs more to monitor.
    case 'strings': r.strings++; m.fewerCards = 1; break;
  }
}

/** Call once when r.battle is over. */
export function finishBattle(r: Run, meta: Meta) {
  const b = r.battle;
  if (!b || b.winner === null || r.screen.s !== 'battle') return;
  const { kind, enemy: id } = r.screen, look = enemy(id).look;
  r.trust = b.players[0].face;
  r.stats.exposed += b.players[0].counts.exposed;
  r.corruption = clamp(r.corruption + b.dirty * 2, 0, 100);
  r.battle = null;
  if (kind === 'tutorial') {
    meta.tutorialDone = true; r.tutorial = false; r.trust = r.maxTrust; r.screen = { s: 'map' };
    return;
  }
  if (b.winner === 1) { end(r, meta, false); return; }
  r.wins++;
  meta.journal[look] = Math.min(JOURNAL_LINES, (meta.journal[look] ?? 0) + (kind === 'battle' ? 1 : 2));
  if (id === 'azdaja') { end(r, meta, true); return; }
  const boss = kind === 'boss';
  // More supporters, bigger donations.
  let donations = 12 + Math.floor(r.supporters / 6) + (kind === 'battle' ? 0 : 12);
  donations = Math.floor(donations * Math.max(0.4, 1 - 0.2 * r.strings));
  const supporters = (isTainted(r) ? 4 : 9) + (kind === 'battle' ? 0 : 6);
  r.donations += donations; r.supporters += supporters;
  r.trust = Math.min(r.maxTrust, r.trust + (boss ? 8 : 5));
  if (boss) { r.maxTrust += 3; r.trust += 3; unlock(meta); }
  const leaders = kind !== 'battle' ? offerLeaders(r, 2) : [];
  r.screen = { s: 'reward', cards: offerCards(r, 3, kind !== 'battle'), leaders, donations, supporters, boss };
  dropVila(r);
}
function unlock(meta: Meta) { meta.tier = Math.min(2, meta.tier + 1); }

export function cardCount(r: Run, id: string) { return [...r.deck, ...r.bench].filter(x => x === id).length; }
export function leaderCount(r: Run) { return [...r.deck, ...r.bench].filter(x => CARDS[x].leader).length; }
export function canAdd(r: Run, id: string) {
  if (r.deck.length >= MAX_DECK) return false;
  if (CARDS[id].leader) return cardCount(r, id) === 0 && leaderCount(r) < MAX_LEADERS && !(id === 'vila' && r.corruption > 0);
  return cardCount(r, id) < COPIES;
}
export function offerCards(r: Run, n: number, better = false): string[] {
  const out: string[] = [];
  const pool = r.pool.filter(id => canAdd(r, id));
  for (let g = 0; g < 200 && out.length < n; g++) {
    const id = pick(r, pool), rare = CARDS[id].rarity;
    if (out.includes(id)) continue;
    const odds = better ? [0.45, 1, 0.9] : [1, 0.65, 0.25];
    if (rand(r) < odds[rare]) out.push(id);
  }
  return out;
}
function offerLeaders(r: Run, n: number) {
  // Above 50 corruption, honest leaders will not be seen with you.
  return sample(r, LEADERS.filter(id => id !== 'vila' && canAdd(r, id) && !(r.corruption >= 50 && CARDS[id].honest)), n);
}
function dropVila(r: Run) {
  if (r.corruption > 0) { r.deck = r.deck.filter(x => x !== 'vila'); r.bench = r.bench.filter(x => x !== 'vila'); }
}

export function takeReward(r: Run, id: string | null) {
  if (r.screen.s !== 'reward') return;
  const { boss, cards, leaders } = r.screen;
  if (id && (cards.includes(id) || leaders.includes(id))) {
    if (canAdd(r, id)) r.deck.push(id);
    // Bosses and elites offer a leader as well as a card.
    if (leaders.includes(id) && cards.length) { r.screen = { ...r.screen, leaders: [] }; return; }
    if (cards.includes(id) && leaders.length) { r.screen = { ...r.screen, cards: [] }; return; }
  }
  if (boss) advance(r); else r.screen = { s: 'map' };
}

function advance(r: Run) {
  if (r.act < 1) {
    r.act = 1; r.at = null; r.path = []; r.map = buildMap(r, 1);
    r.trust = Math.min(r.maxTrust, r.trust + Math.ceil(r.maxTrust * 0.35));
    r.screen = { s: 'map' };
  } else if (r.act === 1) {
    r.act = 2; r.round = 0; r.trust = r.maxTrust; bracket(r);
  } else { r.round++; r.trust = Math.min(r.maxTrust, r.trust + 6); bracket(r); }
}

// ---------------------------------------------------------------- events, shop, plenum

export function apply(r: Run, outs: Outcome[]): { notes: Notice[]; follow: 'choose' | 'leader' | 'remove' | null } {
  const notes: Notice[] = [];
  let follow: 'choose' | 'leader' | 'remove' | null = null;
  for (const o of outs) {
    switch (o.k) {
      case 'trust': r.trust = clamp(r.trust + o.n, 1, r.maxTrust); notes.push({ k: o.k, n: o.n }); break;
      case 'maxTrust': r.maxTrust += o.n; r.trust = clamp(r.trust + o.n, 1, r.maxTrust); notes.push({ k: o.k, n: o.n }); break;
      case 'donations': case 'supporters': r[o.k] = Math.max(0, r[o.k] + o.n); notes.push({ k: o.k, n: o.n }); break;
      case 'corruption': r.corruption = clamp(r.corruption + o.n, 0, 100); notes.push({ k: o.k, n: o.n }); break;
      case 'card':
        if (canAdd(r, o.id)) { r.deck.push(o.id); notes.push({ k: 'card', id: o.id }); } else notes.push({ k: 'nocard', id: o.id });
        break;
      // The player is told that something was planted, never what or when.
      case 'seed': r.seeds.push({ id: o.id, fuse: 2 + randInt(r, 4) }); notes.push({ k: 'seed' }); break;
      default: follow = o.k;
    }
  }
  dropVila(r);
  return { notes, follow };
}
export function chooseOption(r: Run, optionId: string) {
  if (r.screen.s !== 'event' || r.screen.result) return;
  const e = event(r.screen.id), o = e.options.find(x => x.id === optionId);
  if (!o || (o.cost ?? 0) > r.donations) return;
  r.donations -= o.cost ?? 0;
  if (e.kind === 'temptation') o.id === 'refuse' ? r.stats.refused++ : r.stats.taken++;
  const { notes, follow } = apply(r, o.out);
  const done: Screen = { s: 'event', id: e.id, result: notes };
  if (follow === 'remove') r.screen = { s: 'remove', then: { s: 'map' } };
  else if (follow === 'choose') r.screen = { s: 'choose', cards: offerCards(r, 3), then: { s: 'map' } };
  else if (follow === 'leader') r.screen = { s: 'choose', cards: offerLeaders(r, 2), then: { s: 'map' } };
  else r.screen = done;
}
export function pickChosen(r: Run, id: string | null) {
  if (r.screen.s !== 'choose') return;
  if (id && r.screen.cards.includes(id) && canAdd(r, id)) r.deck.push(id);
  r.screen = r.screen.then;
}
export function removeCard(r: Run, index: number | null) {
  if (r.screen.s !== 'remove') return;
  if (index !== null && r.deck.length > MIN_DECK) r.deck.splice(index, 1);
  r.screen = r.screen.then;
}
export const toMap = (r: Run) => { r.screen = { s: 'map' }; };

const PRICE = [28, 42, 60];
function stock(r: Run): ShopItem[] {
  const items: ShopItem[] = offerCards(r, 4, true).map(id => ({ id, price: PRICE[CARDS[id].rarity], sold: false }));
  const l = offerLeaders(r, 1)[0];
  if (l) items.push({ id: l, price: 85, sold: false });
  // Under the counter: free of charge, not free of cost.
  const shady = [...HOME_CORRUPT, ...FOREIGN_CORRUPT].filter(id => canAdd(r, id));
  items.push({ id: pick(r, shady), price: 0, sold: false, corrupt: true });
  return items;
}
export const HEAL_PRICE = 18, REMOVE_PRICE = 30;
export function buy(r: Run, i: number) {
  if (r.screen.s !== 'shop') return;
  const it = r.screen.items[i];
  if (!it || it.sold || it.price > r.donations || !canAdd(r, it.id)) return;
  r.donations -= it.price; r.deck.push(it.id); it.sold = true;
  if (it.corrupt) {
    r.corruption = clamp(r.corruption + 10, 0, 100); r.stats.taken++;
    const kind: SeedKind = FOREIGN_CORRUPT.includes(it.id) ? 'strings' : pick(r, ['spy', 'scandal', 'recording', 'defector'] as const);
    r.seeds.push({ id: kind, fuse: 2 + randInt(r, 4) });
    dropVila(r);
  }
}
export function shopHeal(r: Run) {
  if (r.screen.s !== 'shop' || r.screen.healed || r.donations < HEAL_PRICE) return;
  r.donations -= HEAL_PRICE; r.screen.healed = true; r.trust = Math.min(r.maxTrust, r.trust + 5);
}
export function shopRemove(r: Run) {
  if (r.screen.s !== 'shop' || r.screen.removed || r.donations < REMOVE_PRICE || r.deck.length <= MIN_DECK) return;
  r.donations -= REMOVE_PRICE;
  r.screen = { s: 'remove', then: { ...r.screen, removed: true } };
}

export const confessCost = (r: Run) => 3 + Math.floor(r.corruption / 20);
export function plenum(r: Run, what: 'rest' | 'remove' | 'confess') {
  if (r.screen.s !== 'plenum' || r.screen.result) return;
  if (what === 'rest') r.screen.result = apply(r, [{ k: 'trust', n: 8 }]).notes;
  else if (what === 'remove') r.screen = { s: 'remove', then: { s: 'map' } };
  else if (r.corruption > 0 || r.seeds.length) {
    const cost = confessCost(r), notes = apply(r, [{ k: 'trust', n: -cost }, { k: 'corruption', n: -30 }]).notes;
    // Everything hidden comes out now, on your terms: it costs less than being caught.
    for (const s of r.seeds) {
      if (s.id === 'invoice') r.donations = Math.floor(r.donations * 0.7);
      else r.supporters = Math.max(0, r.supporters - 5);
      notes.push({ k: 'confessed', id: s.id });
    }
    r.seeds = []; r.strings = 0;
    r.screen.result = notes;
  }
}

// ---------------------------------------------------------------- the election

const CHEATS: CheatId[] = ['phantoms', 'blackout', 'buses', 'queues'];
function bracket(r: Run) {
  r.screen = { s: 'bracket', cheats: sample(r, CHEATS, r.round === 0 ? 1 : 2).map(id => ({ id, blocked: false })) };
}
export const monitorCost = (r: Run) => MONITORS + r.strings * 5;
export function blockCheat(r: Run, id: CheatId) {
  if (r.screen.s !== 'bracket') return;
  const c = r.screen.cheats.find(x => x.id === id);
  if (!c || c.blocked || r.supporters < monitorCost(r)) return;
  r.supporters -= monitorCost(r); c.blocked = true;
}
export function toggleBench(r: Run, from: 'deck' | 'bench', i: number) {
  if (r.screen.s !== 'bracket') return;
  if (from === 'deck' && r.deck.length > 10) r.bench.push(...r.deck.splice(i, 1));
  if (from === 'bench') r.deck.push(...r.bench.splice(i, 1));
}
export function startMatch(r: Run) {
  if (r.screen.s !== 'bracket') return;
  const on = (id: CheatId) => r.screen.s === 'bracket' && r.screen.cheats.some(c => c.id === id && !c.blocked);
  startBattle(r, TOURNAMENT[r.round],
    { enemyUnits: on('phantoms') ? ['phantom', 'phantom'] : [], fewerCards: on('queues') ? 2 : 0 },
    { grip: on('buses') ? 5 : 0, monopoly: on('blackout') ? 1 : 0 });
}

export type Ending = 'clean' | 'stained' | 'scaled' | 'colleague' | 'lost' | 'lostscaled';
export function ending(r: Run): Ending {
  const won = r.screen.s === 'end' && r.screen.won;
  if (r.corruption >= 100) return 'colleague';
  if (!won) return r.corruption >= 50 ? 'lostscaled' : 'lost';
  return r.corruption < 25 ? 'clean' : r.corruption < 75 ? 'stained' : 'scaled';
}
/** Final share of the vote: supporters you kept push it up, corruption drags it down. */
export const voteShare = (r: Run) => clamp(50.4 + r.supporters / 25 - r.corruption / 40, 50.1, 63.9);

function end(r: Run, meta: Meta, won: boolean) {
  r.screen = { s: 'end', won };
  meta.runs++; unlock(meta);
  if (won) { meta.wins++; meta.maxMutation = Math.min(5, Math.max(meta.maxMutation, r.mutation + 1)); }
  const e = ending(r);
  if (!meta.endings.includes(e)) meta.endings.push(e);
}

/** 0 = the gloom of the opening, 1 = full daylight. Corruption keeps the lights off. */
export const brightness = (r: Run) => (r.corruption >= 50 ? 0 : clamp(r.wins / 12, 0, 1));
