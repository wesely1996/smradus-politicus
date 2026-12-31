import { describe, expect, test } from 'vitest';
import { choose } from '../src/engine/ai';
import { act, atkOf, def, draw, expose, hitFace, hpOf, newBattle, summon } from '../src/engine/battle';
import { ENEMIES } from '../src/content/enemies';
import { STARTER } from '../src/content/cards';
import type { State } from '../src/engine/types';

function setup(o: { passive?: State['passive']; monopoly?: number; deck?: string[]; edeck?: string[] } = {}): State {
  const s = newBattle({ seed: 7, deck: o.deck ?? Array(10).fill('freshman'), trust: 20, maxTrust: 20,
    enemy: { id: 'x', passive: o.passive ?? 'none', deck: o.edeck ?? Array(10).fill('piglet'), grip: 20, monopoly: o.monopoly ?? 0 } });
  s.token = 0;
  act(s, 0, { t: 'mulligan', uids: [] });
  return s;
}
const give = (s: State, id: string, side: 0 | 1 = 0) => { const h = { uid: s.uid++, id }; s.players[side].hand.push(h); s.players[side].mana = 10; return h.uid; };
const endRound = (s: State) => { act(s, s.turn, { t: 'pass' }); act(s, s.turn, { t: 'pass' }); };

describe('rounds and cards', () => {
  test('opens with 4 cards, then draws 1 per round', () => {
    const s = setup();
    expect(s.players[0].hand.length).toBe(5);
    endRound(s);
    expect(s.players[0].hand.length).toBe(6);
  });
  test('an empty hand is refilled with 4', () => {
    const s = setup(); s.players[0].hand = [];
    endRound(s);
    expect(s.players[0].hand.length).toBe(4);
  });
  test('the discard pile reshuffles and running dry is not a loss', () => {
    const s = setup(), p = s.players[0];
    p.hand = []; p.deck = []; p.discard = ['banner'];
    draw(s, 0, 4);
    expect(p.hand.map(h => h.id)).toEqual(['banner']);
    expect(s.winner).toBeNull();
  });
  test('at most 3 energy is saved, and only for actions and diffusions', () => {
    const s = setup();
    for (let i = 0; i < 4; i++) endRound(s);
    expect(s.players[0].bank).toBe(3);
    s.players[0].mana = 0; s.turn = 0;
    const rally = give(s, 'rally'), unit = give(s, 'banner'); s.players[0].mana = 0;
    expect(act(s, 0, { t: 'play', uid: unit })).toBe(false);
    expect(act(s, 0, { t: 'play', uid: rally })).toBe(true);
  });
  test('the attack token alternates', () => {
    const s = setup(); expect(s.token).toBe(0); endRound(s); expect(s.token).toBe(1);
  });
});

describe('combat', () => {
  test('unblocked damage is reduced by Media Monopoly on every hit', () => {
    const s = setup({ monopoly: 2 });
    const a = summon(s, 0, 'banner')!, b = summon(s, 0, 'veteran')!;
    act(s, 0, { t: 'attack', units: [a.uid, b.uid] });
    act(s, 1, { t: 'block', pairs: {} });
    expect(s.players[1].face).toBe(20 - 1 - 2);
  });
  test('exposing units lower the monopoly before they hit', () => {
    const s = setup({ monopoly: 1 }), a = summon(s, 0, 'reporter')!;
    act(s, 0, { t: 'attack', units: [a.uid] }); act(s, 1, { t: 'block', pairs: {} });
    expect(s.players[1].monopoly).toBe(0); expect(s.players[1].face).toBe(18);
  });
  test('loud damage carries through a blocker, others stop', () => {
    const s = setup(), a = summon(s, 0, 'tractors')!, b = summon(s, 1, 'piglet')!;
    act(s, 0, { t: 'attack', units: [a.uid] }); act(s, 1, { t: 'block', pairs: { [a.uid]: b.uid } });
    expect(s.players[1].face).toBe(17); expect(s.players[1].board.length).toBe(0);
  });
  test('anonymous units cannot be blocked by ordinary ones', () => {
    const s = setup(), a = summon(s, 0, 'cyclist')!, b = summon(s, 1, 'sow')!;
    act(s, 0, { t: 'attack', units: [a.uid] }); act(s, 1, { t: 'block', pairs: { [a.uid]: b.uid } });
    expect(s.players[1].face).toBe(17);
  });
  test('stunned units neither block nor hit back', () => {
    const s = setup(), a = summon(s, 0, 'banner')!, b = summon(s, 1, 'piglet')!;
    b.stunned = true;
    act(s, 0, { t: 'attack', units: [a.uid] }); act(s, 1, { t: 'block', pairs: { [a.uid]: b.uid } });
    expect(s.players[1].face).toBe(17);
  });
});

describe('special rules', () => {
  test('followers are discarded when they die, leaders are gone for the battle', () => {
    const s = setup(), l = summon(s, 0, 'grandma')!, f = summon(s, 0, 'banner')!;
    l.dmg = 99; f.dmg = 99; s.players[0].discard = [];
    act(s, 0, { t: 'play', uid: give(s, 'groupchat') }); // resolving an action sweeps the board
    const p = s.players[0], everywhere = [...p.discard, ...p.deck, ...p.hand.map(h => h.id)];
    expect(everywhere).toContain('banner'); expect(everywhere).not.toContain('grandma');
  });
  test('leaders level up when their condition is met', () => {
    const s = setup(), w = summon(s, 0, 'whistleblower')!;
    expose(s, 0, 3);
    act(s, 0, { t: 'play', uid: give(s, 'groupchat') });
    expect(w.leveled).toBe(true); expect([atkOf(w), hpOf(w)]).toEqual([4, 5]);
  });
  test('a diffusion can cancel an enemy action', () => {
    const s = setup(); s.turn = 1;
    const c = give(s, 'legalaid'), a = give(s, 'smear', 1);
    act(s, 1, { t: 'play', uid: a });
    expect(s.phase).toBe('respond');
    act(s, 0, { t: 'play', uid: c });
    expect(s.players[0].face).toBe(20); expect(s.phase).toBe('main'); expect(s.turn).toBe(0);
  });
  test('fake diplomas are revealed by exposing', () => {
    const s = setup({ passive: 'ogre' }), u = summon(s, 1, 'honorary')!;
    expect(u.fake).toEqual([5, 5]); expose(s, 0, 1); expect(u.fake).toBeNull();
  });
  test('vampires rise, werewolves get their moon, Aždaja grows heads', () => {
    let s = setup({ passive: 'vampir' });
    const v = summon(s, 1, 'voter')!; v.dmg = 1;
    act(s, 0, { t: 'play', uid: give(s, 'groupchat') });
    expect(hpOf(v)).toBe(1); expect(v.rose).toBe(true);
    s = setup({ passive: 'vukodlak' });
    const w = summon(s, 1, 'pup')!; endRound(s); expect(atkOf(w)).toBe(2); endRound(s); expect(atkOf(w)).toBe(4);
    s = setup({ passive: 'azdaja' });
    hitFace(s, 1, 8); expect(s.headPhase).toBe(1); hitFace(s, 1, 8); expect(s.headPhase).toBe(2);
  });
  test('a held Scandal costs 1 Trust per round', () => {
    const s = setup(); give(s, 'scandal'); endRound(s); expect(s.players[0].face).toBe(19);
  });
  test('damage cannot revive a finished battle', () => {
    const s = setup(); hitFace(s, 1, 50); expect(s.winner).toBe(0); expect(s.phase).toBe('over');
    expect(act(s, 0, { t: 'pass' })).toBe(false);
  });
});

test('every enemy can be played to the end, and the state survives JSON at every step', () => {
  for (const e of ENEMIES) {
    let s = newBattle({ seed: 3, deck: STARTER, trust: 20, maxTrust: 20, enemy: e });
    for (let i = 0; i < 3000 && s.phase !== 'over'; i++) {
      s = JSON.parse(JSON.stringify(s));
      expect(act(s, s.turn, choose(s, s.turn))).toBe(true);
      for (const p of s.players) {
        expect(p.board.length).toBeLessThanOrEqual(5); expect(p.hand.length).toBeLessThanOrEqual(8);
        expect(p.mana).toBeGreaterThanOrEqual(0);
        for (const u of p.board) { expect(def(u.id)).toBeTruthy(); if (s.phase !== 'over') expect(hpOf(u)).toBeGreaterThan(0); }
      }
      s.events = [];
    }
    expect(s.phase).toBe('over');
  }
}, 60000);
