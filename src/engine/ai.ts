import {
  act, atkOf, BOARD, canAttackWith, canBlock, cloneState, def, findUnit, has, hpOf, needsTarget, other, playable, targetsFor,
} from './battle';
import type { Action, Side, State, Unit } from './types';

/** Greedy one-step search. It plays both sides: the monsters in the game and the student in simulations. */

function unitValue(u: Unit): number {
  const a = Math.max(0, u.atk), h = Math.max(0, u.hp - u.dmg);
  let v = a * 1.15 + h * 0.95 + 0.5;
  if (u.shield) v += 1.2;
  if (has(u, 'anonymous')) v += a * 0.4;
  if (has(u, 'loud')) v += a * 0.15;
  if (has(u, 'drain')) v += a * 0.35;
  if (has(u, 'inat')) v += 1;
  if (has(u, 'exposing')) v += 0.8;
  if (has(u, 'rise') && !u.rose) v += 1;
  if (def(u.id).leader) v += u.leveled ? 5 : 2;
  return v;
}

export function evaluate(s: State, me: Side): number {
  if (s.winner !== null) return s.winner === me ? 1000 : -1000;
  let score = 0;
  for (const side of [0, 1] as Side[]) {
    const p = s.players[side], sign = side === me ? 1 : -1;
    let v = p.hand.reduce((n, h) => n + (h.id === 'scandal' ? -1.5 : 1.6), 0);
    v += p.face * (p.face < 8 ? 1.3 : 0.75) + p.monopoly * 2.2;
    v -= p.deck.filter(x => x === 'scandal').length * 0.9;
    v += Math.min(3, p.bank) * 0.3;
    const canStrike = s.token === side && !s.attacked;
    for (const u of p.board) {
      v += unitValue(u);
      // Temporary boosts only matter if there is still a fight to use them in.
      if (canStrike) v += u.tAtk * 0.8 + u.tHp * 0.3;
      if (u.stunned) v -= s.attacked ? 0 : atkOf(u) * 0.55;
    }
    score += sign * v;
  }
  return score;
}

/** Play out whatever is half-resolved, with nobody responding. */
function settle(s: State) {
  for (let i = 0; i < 6 && (s.phase === 'respond' || s.phase === 'clash'); i++) act(s, s.turn, { t: 'pass' });
}
function outcome(s: State, side: Side, a: Action, me: Side): number {
  const c = cloneState(s);
  act(c, side, a);
  settle(c);
  if (c.phase === 'block') { act(c, c.turn, bestBlocks(c)); settle(c); }
  return evaluate(c, me);
}

/** Cheap combat estimate from the defender's point of view. */
function guess(s: State, pairs: { a: number; b: number | null }[]): number {
  let face = s.players[s.turn].face, v = 0;
  const mono = s.players[s.turn].monopoly;
  for (const p of pairs) {
    const a = findUnit(s, p.a);
    if (!a || a.stunned) continue;
    if (p.b === null) { const n = Math.max(0, atkOf(a) - mono); face -= n; v -= n * 0.9; continue; }
    const b = findUnit(s, p.b)!;
    const toB = b.shield ? 0 : Math.max(0, atkOf(a) - (has(b, 'inat') ? 1 : 0));
    const bDies = toB >= hpOf(b);
    const toA = (has(a, 'firstword') && bDies) || a.shield ? 0 : Math.max(0, atkOf(b) - (has(a, 'inat') ? 1 : 0));
    v += toA >= hpOf(a) ? unitValue(a) : toA * 0.5;
    v -= bDies ? unitValue(b) : toB * 0.5;
    if (has(a, 'loud') && !b.shield) { const n = Math.max(0, atkOf(a) - hpOf(b) - mono); face -= n; v -= n * 0.9; }
  }
  if (face <= 0) v -= 500;
  else if (face <= 5) v -= (6 - face) * 1.5;
  return v;
}

export function bestBlocks(s: State): Action {
  const pairs = s.combat!.map(p => ({ ...p })), free = new Set(s.players[s.turn].board.map(u => u.uid));
  let best = guess(s, pairs);
  for (;;) {
    let move: { i: number; b: number; v: number } | null = null;
    pairs.forEach((p, i) => {
      if (p.b !== null) return;
      const a = findUnit(s, p.a);
      if (!a) return;
      for (const id of free) {
        if (!canBlock(a, findUnit(s, id)!)) continue;
        p.b = id;
        const v = guess(s, pairs);
        p.b = null;
        if (v > (move?.v ?? best + 0.05)) move = { i, b: id, v };
      }
    });
    const m = move as { i: number; b: number; v: number } | null;
    if (!m) break;
    pairs[m.i].b = m.b; free.delete(m.b); best = m.v;
  }
  return { t: 'block', pairs: Object.fromEntries(pairs.filter(p => p.b !== null).map(p => [p.a, p.b!])) };
}

function plays(s: State, side: Side): Action[] {
  const out: Action[] = [], seen = new Set<string>();
  for (const h of playable(s, side)) {
    if (seen.has(h.id)) continue;
    seen.add(h.id);
    const d = def(h.id), ts = needsTarget(d) ? targetsFor(s, side, d) : [];
    if (ts.length) for (const t of ts) out.push({ t: 'play', uid: h.uid, target: t.uid });
    else out.push({ t: 'play', uid: h.uid });
  }
  return out;
}

function bestAttack(s: State, side: Side): { a: Action; v: number } | null {
  const us = canAttackWith(s, side);
  if (!us.length) return null;
  let best: { a: Action; v: number } | null = null;
  for (let m = 1; m < 1 << us.length; m++) {
    const a: Action = { t: 'attack', units: us.filter((_, i) => m & (1 << i)).map(u => u.uid) };
    // Impatience: the longer it drags on, the less an even trade looks like a reason to wait.
    const v = outcome(s, side, a, side) + (a.t === 'attack' ? a.units.length * Math.min(2.5, s.round * 0.18) : 0);
    if (!best || v > best.v) best = { a, v };
  }
  return best;
}

export function choose(s: State, side: Side): Action {
  if (s.phase === 'mulligan') {
    return { t: 'mulligan', uids: s.players[0].hand.filter(h => def(h.id).cost > 3).map(h => h.uid) };
  }
  if (s.phase === 'respond' || s.phase === 'clash' || s.phase === 'block') {
    const base: Action = s.phase === 'block' ? bestBlocks(s) : { t: 'pass' };
    let best: { a: Action; v: number } = { a: base, v: outcome(s, side, base, side) + 1.2 };
    for (const a of plays(s, side)) {
      const c = cloneState(s);
      act(c, side, a);
      if (c.phase === 'block') act(c, side, bestBlocks(c));
      settle(c);
      const v = evaluate(c, side);
      if (v > best.v) best = { a, v };
    }
    return best.a;
  }
  const now = evaluate(s, side);
  const attack = bestAttack(s, side);
  if (attack && attack.v > 500) return attack.a;
  let best: { a: Action; v: number } | null = null;
  for (const a of plays(s, side)) {
    const id = s.players[side].hand.find(h => a.t === 'play' && h.uid === a.uid)!.id, d = def(id);
    if (d.type === 'diffusion') continue; // saved for responses
    if (d.type === 'unit' && s.players[side].board.length >= BOARD) continue;
    let v = outcome(s, side, a, side) - now;
    if (d.type === 'unit') v += 1; // tempo
    if (id === 'scandal') v += 2;
    if (!best || v > best.v) best = { a, v };
  }
  // If the opponent has already passed, passing ends the round, so swing first if it is worth it.
  if (best && best.v > 0.3) return best.a;
  if (attack && attack.v > now + 0.2) return attack.a;
  return { t: 'pass' };
}
export { other };
