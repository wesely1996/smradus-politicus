import { CARDS } from '../content/cards';
import { pick, randInt, shuffle } from './rng';
import type {
  Action, BattleConfig, CardDef, Counter, Effect, GameEvent, HandCard, Keyword, Player, Side, State, Trigger, Unit, Where,
} from './types';

export const BOARD = 5;
export const HAND = 8;
export const OPENING = 4;
export const MAX_ROUNDS = 40;
/** From this round tension boils over: every unit gains power each round, so standoffs end. */
export const BOILING = 6;
export const boil = (round: number) => Math.max(0, round - BOILING + 1);

export const def = (id: string): CardDef => {
  const d = CARDS[id];
  if (!d) throw new Error(`Unknown card ${id}`);
  return d;
};
export const other = (s: Side): Side => (s === 0 ? 1 : 0);
export const atkOf = (u: Unit) => Math.max(0, u.atk + u.tAtk);
export const hpOf = (u: Unit) => u.hp + u.tHp - u.dmg;
export const has = (u: Unit, k: Keyword) => u.kws.includes(k) || u.tKws.includes(k);
export const findUnit = (s: State, uid?: number) =>
  uid === undefined ? undefined : s.players[0].board.find(u => u.uid === uid) ?? s.players[1].board.find(u => u.uid === uid);

const emit = (s: State, e: GameEvent) => { s.events.push(e); };

// ---------------------------------------------------------------- setup

function player(face: number, maxFace: number, monopoly: number, deck: string[]): Player {
  return {
    face, maxFace, monopoly, mana: 0, maxMana: 0, bank: 0, hand: [], deck, discard: [], board: [],
    counts: { exposed: 0, spells: 0, gripDmg: 0, healed: 0, attacks: 0, summoned: 0, deaths: 0 }, unitsPlayed: 0,
  };
}

export function newBattle(c: BattleConfig): State {
  const s: State = {
    rng: c.seed | 0, uid: 1, round: 0, phase: 'mulligan', token: 0, attacked: false, turn: 0, passes: 0,
    pending: null, combat: null, enemyId: c.enemy.id, passive: c.enemy.passive, headPhase: 0,
    players: [player(c.trust, c.maxTrust, 0, []), player(c.enemy.grip, c.enemy.grip, c.enemy.monopoly, [])],
    mods: c.mods ?? {}, faculty: c.faculty ?? 'drama', winner: null, dirty: 0, revived: 0, events: [],
  };
  s.players[0].deck = shuffle(s, [...c.deck, ...Array(s.mods.scandals ?? 0).fill('scandal')]);
  s.players[1].deck = shuffle(s, [...c.enemy.deck]);
  s.token = randInt(s, 2) as Side;
  s.players[1].maxMana = -(c.enemy.lag ?? 0); // early enemies are slow to wake up
  draw(s, 0, OPENING - (s.mods.fewerCards ?? 0));
  draw(s, 1, OPENING);
  for (const id of s.mods.enemyUnits ?? []) summon(s, 1, id);
  if (s.mods.enemyShield) s.players[1].board.forEach(u => (u.shield = true));
  return s;
}

export function cloneState(s: State): State {
  const cu = (u: Unit): Unit => ({ ...u, kws: [...u.kws], tKws: [...u.tKws], equip: [...u.equip] });
  const cp = (p: Player): Player => ({
    ...p, hand: [...p.hand], deck: [...p.deck], discard: [...p.discard], board: p.board.map(cu), counts: { ...p.counts },
  });
  return {
    ...s, events: [], pending: s.pending && { ...s.pending },
    combat: s.combat && s.combat.map(x => ({ ...x })), players: [cp(s.players[0]), cp(s.players[1])],
  };
}

// ---------------------------------------------------------------- cards and mana

export function draw(s: State, side: Side, n: number) {
  const p = s.players[side];
  for (let i = 0; i < n; i++) {
    if (p.hand.length >= HAND) return;
    if (!p.deck.length) {
      if (!p.discard.length) return; // running out is never a loss
      p.deck = shuffle(s, p.discard);
      p.discard = [];
      emit(s, { t: 'reshuffle', side });
    }
    p.hand.push({ uid: s.uid++, id: p.deck.pop()! });
  }
}

export function costOf(s: State, side: Side, id: string): number {
  const d = def(id);
  let c = d.cost;
  if (d.type === 'action' || d.type === 'diffusion') {
    for (const u of s.players[side].board) if (u.leveled && !u.silenced) c -= def(u.id).level?.spellDiscount ?? 0;
  }
  return Math.max(0, c);
}
const usesBank = (d: CardDef) => d.type === 'action' || d.type === 'diffusion';
export function canAfford(s: State, side: Side, id: string) {
  const p = s.players[side];
  return costOf(s, side, id) <= p.mana + (usesBank(def(id)) ? p.bank : 0);
}

export function targetsFor(s: State, side: Side, d: CardDef): Unit[] {
  const mine = s.players[side].board, theirs = s.players[other(side)].board;
  if (d.type === 'equipment') return mine.filter(u => u.equip.length < (def(u.id).leader ? 2 : 1));
  switch (d.target) {
    case 'ally': return mine;
    case 'enemy': return theirs;
    case 'attacker': return theirs.filter(u => s.combat?.some(p => p.a === u.uid) ?? false);
    default: return [];
  }
}
export const needsTarget = (d: CardDef) => d.type === 'equipment' || !!d.target;

export function canPlay(s: State, side: Side, h: HandCard): boolean {
  if (s.turn !== side || s.phase === 'over' || s.phase === 'mulligan') return false;
  const d = def(h.id);
  if (!canAfford(s, side, h.id)) return false;
  if (s.phase !== 'main' && d.type !== 'diffusion') return false;
  const cancel = d.on?.play?.find(e => e.op === 'cancel') as { max?: number } | undefined;
  if (cancel) {
    if (s.phase !== 'respond' || !s.pending) return false;
    if (cancel.max !== undefined && def(s.pending.id).cost > cancel.max) return false;
  }
  if (d.type === 'unit') return s.players[side].board.length < BOARD; // a missing battlecry target is fine
  if (needsTarget(d)) return targetsFor(s, side, d).length > 0;
  return true;
}
export const playable = (s: State, side: Side) => s.players[side].hand.filter(h => canPlay(s, side, h));

export const canAttackWith = (s: State, side: Side) =>
  s.phase === 'main' && s.turn === side && s.token === side && !s.attacked
    ? s.players[side].board.filter(u => !u.stunned && atkOf(u) > 0) : [];

export function canBlock(a: Unit, b: Unit): boolean {
  if (b.stunned) return false;
  if (has(a, 'anonymous') && !has(b, 'anonymous')) return false;
  if (has(a, 'intimidate') && atkOf(b) <= 2) return false;
  return true;
}

// ---------------------------------------------------------------- units

export function summon(s: State, side: Side, id: string): Unit | null {
  const p = s.players[side];
  if (p.board.length >= BOARD) return null;
  const d = def(id);
  const u: Unit = {
    uid: s.uid++, id, side, owner: side, atk: d.atk ?? 0, hp: d.hp ?? 1, dmg: 0, tAtk: 0, tHp: 0,
    kws: (d.kws ?? []).filter(k => k !== 'shielded'), tKws: [], equip: [],
    shield: !!d.kws?.includes('shielded'), stunned: false, leveled: false, rose: false, silenced: false, fake: d.fake ?? null,
  };
  heat(s, u);
  if (s.passive === 'vukodlak' && side === 1 && isMoon(s)) moonBuff(u);
  p.board.push(u);
  count(s, side, 'summoned', 1);
  emit(s, { t: 'summon', side, uid: u.uid, id });
  return u;
}
export const isMoon = (s: State) => s.round > 0 && s.round % 3 === 0;
/** Boiling Point: +1 power per round, and from three rounds in, nobody can be chump-blocked. */
function heat(s: State, u: Unit) {
  const n = boil(s.round);
  u.tAtk += n;
  if (n >= 3) u.tKws.push('loud');
}
function moonBuff(u: Unit) { u.tAtk += 2; u.tHp += 1; if (!u.tKws.includes('loud')) u.tKws.push('loud'); }

function reveal(s: State, u: Unit) {
  if (u.fake) { u.fake = null; emit(s, { t: 'reveal', uid: u.uid, side: u.side }); }
}

/** Returns the damage that got through. */
function hurt(s: State, u: Unit, n: number): number {
  if (n <= 0) return 0;
  reveal(s, u);
  if (u.shield) { u.shield = false; emit(s, { t: 'shield', uid: u.uid, side: u.side }); return 0; }
  if (has(u, 'inat')) n--;
  if (n <= 0) return 0;
  u.dmg += n;
  emit(s, { t: 'dmg', uid: u.uid, side: u.side, n });
  return n;
}

function count(s: State, side: Side, c: Counter, n: number) {
  s.players[side].counts[c] += n;
}
function checkLevels(s: State) {
  for (const p of s.players) for (const u of p.board) {
    const lv = def(u.id).level;
    if (!lv || u.leveled || u.silenced || p.counts[lv.counter] < lv.n) continue;
    const d = def(u.id);
    u.leveled = true;
    u.atk += lv.atk - (d.atk ?? 0);
    u.hp += lv.hp - (d.hp ?? 0);
    for (const k of lv.kws) if (k === 'shielded') u.shield = true; else if (!u.kws.includes(k)) u.kws.push(k);
    emit(s, { t: 'level', uid: u.uid, side: u.side, id: u.id });
  }
}

export function healFace(s: State, side: Side, n: number) {
  const p = s.players[side], real = Math.min(n, p.maxFace - p.face);
  // Count the attempt: a pot of soup is still a pot of soup when nobody is hungry.
  count(s, side, 'healed', n);
  if (real > 0) { p.face += real; emit(s, { t: 'heal', side, n: real }); }
}
/** Damage to Trust or Grip. Each point of Media Monopoly swallows 1 damage from every hit. */
export function hitFace(s: State, side: Side, n: number): number {
  const p = s.players[side];
  const real = Math.max(0, n - p.monopoly);
  p.face -= real;
  count(s, other(side), 'gripDmg', real);
  emit(s, { t: 'face', side, n: real });
  if (side === 1 && s.passive === 'azdaja' && p.face > 0) growHead(s);
  if (p.face <= 0 && s.winner === null) {
    p.face = 0; s.winner = other(side); s.phase = 'over'; s.combat = null; s.pending = null;
  }
  return real;
}
export function expose(s: State, by: Side, n: number) {
  const p = s.players[other(by)];
  count(s, by, 'exposed', n);
  const real = Math.min(n, p.monopoly);
  p.monopoly -= real;
  emit(s, { t: 'expose', side: other(by), n: real });
  p.board.forEach(u => reveal(s, u));
}
function addMonopoly(s: State, side: Side, n: number) {
  const p = s.players[side], before = p.monopoly;
  p.monopoly = Math.max(before, Math.min(3, before + n)); // rebuilt walls are never as thick
  if (p.monopoly > before) emit(s, { t: 'monopoly', side, n: p.monopoly - before });
}

/** Aždaja loses a head at two thirds and one third Grip; each new head plays by new rules. */
function growHead(s: State) {
  const p = s.players[1], want = p.face <= p.maxFace / 3 ? 2 : p.face <= (p.maxFace * 2) / 3 ? 1 : 0;
  if (want <= s.headPhase) return;
  s.headPhase = want;
  emit(s, { t: 'phase', side: 1, n: want });
  if (want === 1) steal(s, 1);
  else addMonopoly(s, 1, 1);
}

function remove(s: State, u: Unit) {
  const b = s.players[u.side].board, i = b.indexOf(u);
  if (i >= 0) b.splice(i, 1);
  if (s.combat) for (const p of s.combat) if (p.b === u.uid) p.b = -1; // stays "blocked" by an empty chair
}

function sweep(s: State) {
  for (let guard = 0; guard < 30; guard++) {
    const dead = [...s.players[0].board, ...s.players[1].board].filter(u => hpOf(u) <= 0);
    if (!dead.length) break;
    for (const u of dead) {
      if (has(u, 'rise') && !u.rose && !u.silenced) {
        u.rose = true; u.dmg = u.hp + u.tHp - 1;
        emit(s, { t: 'rise', uid: u.uid, side: u.side });
        continue;
      }
      remove(s, u);
      emit(s, { t: 'die', uid: u.uid, side: u.side, id: u.id });
      count(s, u.side, 'deaths', 1);
      const d = def(u.id), owner = s.players[u.owner];
      owner.discard.push(...u.equip);
      if (!d.leader && !d.token) owner.discard.push(u.id); // a fallen leader is gone for this battle
      if (!u.silenced) run(s, u.side, d.on?.death, { self: u });
      if (u.side === 1) onMonsterDeath(s, u);
    }
  }
  if (s.phase !== 'over') checkLevels(s);
}

function onMonsterDeath(s: State, u: Unit) {
  if (s.passive === 'swine') {
    const p = s.players[1];
    if (p.bank < 3) { p.bank++; emit(s, { t: 'passive', side: 1, id: 'swine' }); }
  }
  if (s.passive === 'vampir' && u.id !== 'phantom' && s.revived !== s.round) {
    s.revived = s.round;
    if (summon(s, 1, 'phantom')) emit(s, { t: 'passive', side: 1, id: 'vampir' });
  }
}

function steal(s: State, by: Side) {
  const victims = s.players[other(by)].board.filter(u => !def(u.id).leader);
  if (!victims.length || s.players[by].board.length >= BOARD) return;
  const u = victims.reduce((a, b) => (atkOf(a) + hpOf(a) <= atkOf(b) + hpOf(b) ? a : b));
  remove(s, u);
  u.side = by; u.stunned = true;
  s.players[by].board.push(u);
  emit(s, { t: 'steal', uid: u.uid, side: by });
}

// ---------------------------------------------------------------- effects

interface Ctx { self?: Unit; target?: number }

function resolveWhere(s: State, side: Side, w: Where, c: Ctx): Unit[] {
  const mine = s.players[side].board, theirs = s.players[other(side)].board;
  const val = (u: Unit) => atkOf(u) + hpOf(u);
  switch (w) {
    case 'self': return c.self && hpOf(c.self) > 0 ? [c.self] : [];
    case 'target': { const u = findUnit(s, c.target); return u ? [u] : []; }
    case 'allies': return [...mine];
    case 'otherAllies': return mine.filter(u => u !== c.self);
    case 'enemies': return [...theirs];
    case 'enemiesPow3': return theirs.filter(u => atkOf(u) <= 3);
    case 'weakestAlly': return mine.length ? [mine.reduce((a, b) => (val(a) <= val(b) ? a : b))] : [];
    case 'strongestEnemy': return theirs.length ? [theirs.reduce((a, b) => (val(a) >= val(b) ? a : b))] : [];
    case 'randomAlly': { const o = mine.filter(u => u !== c.self); return o.length ? [pick(s, o)] : []; }
  }
}

function run(s: State, side: Side, effs: Effect[] | undefined, c: Ctx) {
  if (!effs) return;
  for (const e of effs) {
    if (s.winner !== null) return;
    switch (e.op) {
      case 'damage': resolveWhere(s, side, e.to, c).forEach(u => hurt(s, u, e.n)); break;
      case 'buff':
        for (const u of resolveWhere(s, side, e.to, c)) {
          if (e.temp) { u.tAtk += e.a; u.tHp += e.h; } else { u.atk += e.a; u.hp += e.h; }
          if (e.kw === 'shielded') u.shield = true;
          else if (e.kw) (e.temp ? u.tKws : u.kws).push(e.kw);
          emit(s, { t: 'buff', uid: u.uid, side: u.side });
        }
        break;
      case 'stun':
        for (const u of resolveWhere(s, side, e.to, c)) {
          u.stunned = true;
          emit(s, { t: 'stun', uid: u.uid, side: u.side });
        }
        break;
      case 'kill': resolveWhere(s, side, e.to, c).forEach(u => { u.rose = true; u.dmg = u.hp + u.tHp; }); break;
      case 'mend': resolveWhere(s, side, e.to, c).forEach(u => { u.dmg = Math.max(0, u.dmg - e.n); }); break;
      case 'silence':
        for (const u of resolveWhere(s, side, e.to, c)) {
          reveal(s, u); u.silenced = true; u.kws = []; u.tKws = []; u.shield = false;
        }
        break;
      case 'recall':
        for (const u of resolveWhere(s, side, e.to, c)) {
          remove(s, u);
          const o = s.players[u.owner];
          o.discard.push(...u.equip);
          if (!def(u.id).token) {
            if (o.hand.length < HAND) o.hand.push({ uid: s.uid++, id: u.id });
            else if (!def(u.id).leader) o.discard.push(u.id);
          }
        }
        break;
      case 'steal': steal(s, side); break;
      case 'summon': for (let i = 0; i < e.n; i++) summon(s, side, e.id); break;
      case 'draw': draw(s, side, e.n); break;
      case 'heal': healFace(s, side, e.n); break;
      case 'hit': hitFace(s, other(side), e.n); break;
      case 'expose': expose(s, side, e.n); break;
      case 'monopoly': addMonopoly(s, side, e.n); break;
      case 'mana': s.players[side].mana += e.n; break;
      case 'scandal': {
        const d = s.players[other(side)].deck;
        for (let i = 0; i < e.n; i++) d.splice(randInt(s, d.length + 1), 0, 'scandal');
        emit(s, { t: 'scandal', side: other(side), n: e.n });
        break;
      }
      case 'cancel':
        if (s.pending) {
          emit(s, { t: 'cancel', side: s.pending.side, id: s.pending.id });
          discardCard(s, s.pending.side, s.pending.id);
          s.pending = null;
        }
        break;
    }
  }
}
const triggersOf = (u: Unit, t: Trigger) => {
  if (u.silenced) return undefined;
  const d = def(u.id);
  return (u.leveled ? d.level?.on?.[t] : undefined) ?? d.on?.[t];
};
function discardCard(s: State, side: Side, id: string) {
  if (!def(id).token) s.players[side].discard.push(id);
}

// ---------------------------------------------------------------- rounds

function startRound(s: State) {
  s.round++;
  if (s.round > MAX_ROUNDS) { s.winner = 1; s.phase = 'over'; return; } // the regime can always wait longer
  if (s.round > 1) s.token = other(s.token);
  s.attacked = false; s.passes = 0; s.phase = 'main'; s.turn = s.token;
  emit(s, { t: 'round', n: s.round, side: s.token });
  for (const side of [0, 1] as Side[]) {
    const p = s.players[side];
    if (s.round > 1) p.bank = Math.min(3, p.bank + p.mana);
    p.maxMana = Math.min(10, p.maxMana + 1);
    p.mana = Math.max(0, p.maxMana);
    // An empty hand is refilled in full; otherwise one card per round.
    draw(s, side, p.hand.length === 0 ? OPENING : 1);
  }
  if (boil(s.round)) for (const p of s.players) p.board.forEach(u => heat(s, u));
  if (s.mods.defector && s.round === 3) steal(s, 1);
  roundPassive(s);
  for (const side of [0, 1] as Side[]) {
    for (const u of [...s.players[side].board]) if (s.winner === null) run(s, side, triggersOf(u, 'round'), { self: u });
  }
  sweep(s);
}

function roundPassive(s: State) {
  const say = () => emit(s, { t: 'passive', side: 1, id: s.passive });
  switch (s.passive) {
    case 'vukodlak':
      if (isMoon(s)) { s.players[1].board.forEach(moonBuff); emit(s, { t: 'moon', side: 1 }); }
      break;
    case 'drekavac':
      if (s.round % 3 === 0) { run(s, 1, [{ op: 'scandal', n: 1 }], {}); say(); }
      if (s.round % 5 === 0) addMonopoly(s, 1, 1);
      break;
    case 'psoglav':
      if (s.round % 3 === 2 && summon(s, 1, 'bused')) say();
      break;
    case 'azdaja':
      if (s.headPhase === 0) { const u = s.players[1].board[0]; if (u && !u.shield) { u.shield = true; say(); } }
      if (s.headPhase === 1) healFace(s, 1, 1);
      if (s.headPhase === 2 && s.round % 2 === 0) { addMonopoly(s, 1, 1); say(); }
      break;
  }
}

function endRound(s: State) {
  // Scandals fester while you hold them.
  for (const side of [0, 1] as Side[]) {
    const n = s.players[side].hand.filter(h => h.id === 'scandal').length;
    if (n) hitFace(s, side, n);
    if (s.winner !== null) return;
  }
  for (const p of s.players) for (const u of p.board) {
    u.tAtk = 0; u.tHp = 0; u.tKws = []; u.stunned = false;
    if (hpOf(u) <= 0) u.dmg = u.hp - 1; // losing a temporary boost never kills
  }
  startRound(s);
}

// ---------------------------------------------------------------- combat

function strike(s: State, from: Unit, to: Unit): number {
  return hurt(s, to, atkOf(from));
}
function resolveCombat(s: State) {
  const pairs = s.combat!, atkSide = s.token, defSide = other(atkSide);
  const faceHit = (a: Unit, n: number) => {
    if (n <= 0 || s.winner !== null) return;
    if (has(a, 'exposing')) expose(s, atkSide, 1);
    const real = hitFace(s, defSide, n);
    if (has(a, 'drain') && real && s.winner === null) healFace(s, atkSide, real);
  };
  for (const pr of pairs) {
    if (s.winner !== null) return;
    const a = findUnit(s, pr.a);
    if (!a || a.stunned || hpOf(a) <= 0 || a.side !== atkSide) continue;
    reveal(s, a);
    if (pr.b === null) { faceHit(a, atkOf(a)); continue; }
    const b = findUnit(s, pr.b);
    if (!b || hpOf(b) <= 0) { if (has(a, 'loud')) faceHit(a, atkOf(a)); continue; }
    reveal(s, b);
    const before = hpOf(b), power = atkOf(a), wasShield = b.shield;
    const dealt = strike(s, a, b);
    if (has(a, 'drain') && dealt) healFace(s, atkSide, dealt);
    const silenced = has(a, 'firstword') && hpOf(b) <= 0;
    if (!silenced && !b.stunned) {
      const back = strike(s, b, a);
      if (has(b, 'drain') && back) healFace(s, defSide, back);
    }
    if (has(a, 'loud') && !wasShield && power > before) faceHit(a, power - before);
  }
  if (s.winner !== null) return;
  s.combat = null;
  sweep(s);
  if (s.winner !== null) return;
  s.phase = 'main'; s.turn = defSide; s.passes = 0;
}

// ---------------------------------------------------------------- the one entry point

function resolvePending(s: State) {
  const p = s.pending;
  s.phase = 'main';
  if (p) {
    s.pending = null;
    const d = def(p.id);
    if (!needsTarget(d) || findUnit(s, p.target)) run(s, p.side, d.on?.play, { target: p.target });
    discardCard(s, p.side, p.id);
    sweep(s);
    if (s.winner !== null) return;
    s.turn = other(p.side);
  }
}
const hasResponse = (s: State, side: Side) => playable(s, side).some(h => def(h.id).type === 'diffusion');

export function act(s: State, side: Side, a: Action): boolean {
  if (s.phase === 'over') return false;
  if (a.t === 'mulligan') {
    if (s.phase !== 'mulligan') return false;
    const p = s.players[0], back = p.hand.filter(h => a.uids.includes(h.uid));
    p.hand = p.hand.filter(h => !a.uids.includes(h.uid));
    draw(s, 0, back.length);
    p.deck.push(...back.map(h => h.id));
    shuffle(s, p.deck);
    startRound(s);
    return true;
  }
  if (s.phase === 'mulligan' || s.turn !== side) return false;

  if (a.t === 'play') {
    const p = s.players[side], h = p.hand.find(x => x.uid === a.uid);
    if (!h || !canPlay(s, side, h)) return false;
    const d = def(h.id);
    const options = needsTarget(d) ? targetsFor(s, side, d) : [];
    if (options.length && !options.some(u => u.uid === a.target)) return false;
    let cost = costOf(s, side, h.id);
    if (usesBank(d)) { const b = Math.min(p.bank, cost); p.bank -= b; cost -= b; }
    p.mana -= cost;
    p.hand = p.hand.filter(x => x !== h);
    emit(s, { t: 'play', side, id: h.id });
    if (d.race === 'corrupt' && side === 0) s.dirty++;
    s.passes = 0;
    if (d.type === 'unit') {
      const u = summon(s, side, h.id)!;
      if (side === 0 && p.unitsPlayed++ === 0 && s.faculty === 'drama') { u.atk++; u.hp++; u.shield = true; }
      run(s, side, d.on?.play, { self: u, target: a.target });
      sweep(s);
      if (s.winner === null) s.turn = other(side);
    } else if (d.type === 'equipment') {
      const u = findUnit(s, a.target)!;
      u.equip.push(h.id); u.atk += d.atk ?? 0; u.hp += d.hp ?? 0;
      for (const k of d.kws ?? []) if (k === 'shielded') u.shield = true; else u.kws.push(k);
      emit(s, { t: 'buff', uid: u.uid, side });
      sweep(s);
      s.turn = other(side);
    } else if (d.type === 'action') {
      count(s, side, 'spells', 1);
      s.pending = { side, id: h.id, target: a.target };
      s.phase = 'respond'; s.turn = other(side);
      if (!hasResponse(s, s.turn)) resolvePending(s);
    } else {
      // Diffusions resolve at once and keep the initiative.
      count(s, side, 'spells', 1);
      run(s, side, d.on?.play, { target: a.target });
      discardCard(s, side, h.id);
      sweep(s);
      if (s.winner === null && s.phase === 'respond' && !s.pending) { s.phase = 'main'; s.turn = side; }
      else if (s.winner === null && s.phase === 'clash' && !hasResponse(s, side)) resolveCombat(s);
    }
    return true;
  }

  if (a.t === 'attack') {
    const ok = canAttackWith(s, side), chosen = a.units.map(id => ok.find(u => u.uid === id)).filter(u => !!u) as Unit[];
    if (!chosen.length) return false;
    s.attacked = true; s.passes = 0;
    s.combat = chosen.map(u => ({ a: u.uid, b: null }));
    count(s, side, 'attacks', chosen.length);
    emit(s, { t: 'attack', side, n: chosen.length });
    for (const u of chosen) run(s, side, triggersOf(u, 'attack'), { self: u });
    sweep(s);
    if (s.winner !== null) return true;
    s.phase = 'block'; s.turn = other(side);
    return true;
  }

  if (a.t === 'block') {
    if (s.phase !== 'block' || !s.combat) return false;
    const used = new Set<number>();
    for (const pr of s.combat) {
      const bId = a.pairs[pr.a], at = findUnit(s, pr.a), b = s.players[side].board.find(u => u.uid === bId);
      if (at && b && !used.has(b.uid) && canBlock(at, b)) { pr.b = b.uid; used.add(b.uid); }
    }
    s.phase = 'clash'; s.turn = other(side);
    if (!hasResponse(s, s.turn)) resolveCombat(s);
    return true;
  }

  // pass
  if (s.phase === 'respond') { resolvePending(s); return true; }
  if (s.phase === 'clash') { resolveCombat(s); return true; }
  if (s.phase === 'block') return act(s, side, { t: 'block', pairs: {} });
  s.passes++;
  if (s.passes >= 2) endRound(s); else s.turn = other(side);
  return true;
}
