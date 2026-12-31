import { describe, expect, test } from 'vitest';
import * as R from '../src/run';

const fresh = (seed = 1) => { const m = R.newMeta(); m.tutorialDone = true; return { m, r: R.newRun(seed, m) }; };
const winBattle = (r: R.Run, m: R.Meta) => { r.battle!.winner = 0; r.battle!.phase = 'over'; R.finishBattle(r, m); };

describe('map', () => {
  test('every path passes every solemn scene and reaches the boss', () => {
    for (let seed = 0; seed < 60; seed++) for (const act of [0, 1]) {
      const { r } = fresh(seed), map = R.buildMap(r, act);
      const solemn = map.filter(n => n.type === 'solemn').map(n => n.id);
      expect(solemn.length).toBe(act === 0 ? 3 : 2);
      const walk = (id: number, seen: number[]) => {
        const n = map[id];
        if (!n.next.length) { expect(n.type).toBe('boss'); for (const s of solemn) expect(seen.concat(id)).toContain(s); return; }
        n.next.forEach(x => walk(x, [...seen, id]));
      };
      map.filter(n => n.row === 0).forEach(n => walk(n.id, []));
      // and nothing on the map is unreachable
      const into = new Set(map.flatMap(n => n.next));
      expect(map.filter(n => n.row > 0 && !into.has(n.id))).toEqual([]);
    }
  });
});

describe('corruption', () => {
  test('an accepted offer raises the meter and plants a consequence that later fires', () => {
    const { r } = fresh(); r.screen = { s: 'event', id: 'frontpage', result: null };
    R.chooseOption(r, 'take');
    expect(r.corruption).toBe(12); expect(r.deck).toContain('headline'); expect(r.seeds.length).toBe(1);
    r.seeds[0].fuse = 1;
    R.startBattle(r, 'v1');
    expect(r.screen).toMatchObject({ revealed: ['scandal'] });
    expect([...r.battle!.players[0].deck, ...r.battle!.players[0].hand.map(h => h.id)].filter(x => x === 'scandal').length).toBe(3);
  });
  test('refusing brings supporters and no stain', () => {
    const { r } = fresh(); r.screen = { s: 'event', id: 'gas', result: null };
    R.chooseOption(r, 'refuse'); expect(r.supporters).toBe(35); expect(r.corruption).toBe(0);
  });
  test('foreign strings tax donations and raise the price of monitors until confessed', () => {
    const { r } = fresh(); r.seeds = [{ id: 'strings', fuse: 1 }]; r.corruption = 20;
    R.startBattle(r, 'v1'); expect(r.strings).toBe(1); expect(R.monitorCost(r)).toBe(20);
    r.battle = null; r.screen = { s: 'plenum', result: null }; R.plenum(r, 'confess');
    expect(r.strings).toBe(0); expect(r.corruption).toBe(0); expect(r.trust).toBe(16);
  });
  test('the Vila leaves at the first stain', () => {
    const { r } = fresh(); r.deck.push('vila'); r.screen = { s: 'event', id: 'kum', result: null };
    R.chooseOption(r, 'half'); expect(r.deck).not.toContain('vila'); expect(R.canAdd(r, 'vila')).toBe(false);
  });
  test('the world brightens with wins, unless you are corrupt', () => {
    const { r } = fresh(); r.wins = 6; expect(R.brightness(r)).toBe(0.5); r.corruption = 60; expect(R.brightness(r)).toBe(0);
  });
});

describe('rewards', () => {
  test('more supporters mean bigger donations', () => {
    const got = [20, 120].map(n => { const { r, m } = fresh(); r.supporters = n; R.startBattle(r, 'v1'); winBattle(r, m); return (r.screen as { donations: number }).donations; });
    expect(got[1]).toBeGreaterThan(got[0]);
  });
  test('copies and leaders are capped', () => {
    const { r } = fresh(); r.deck.push('freshman'); expect(R.canAdd(r, 'freshman')).toBe(false); expect(R.canAdd(r, 'whistleblower')).toBe(false);
  });
  test('Trust carries over', () => {
    const { r, m } = fresh(); R.startBattle(r, 'v1'); r.battle!.players[0].face = 9; winBattle(r, m); expect(r.trust).toBe(14);
  });
});

test('the finale: three matches, monitors stop cheats, winning ends the run and unlocks a mutation', () => {
  const { r, m } = fresh(); r.act = 1; R.startBattle(r, 'editor'); winBattle(r, m); R.takeReward(r, null);
  r.supporters = 200;
  for (let i = 0; i < 3; i++) {
    expect(r.screen.s).toBe('bracket');
    if (r.screen.s === 'bracket') { r.screen.cheats.forEach(c => R.blockCheat(r, c.id)); expect(r.screen.cheats.every(c => c.blocked)).toBe(true); }
    R.startMatch(r); expect(r.battle!.players[1].board.length).toBe(0); winBattle(r, m);
    if (i < 2) R.takeReward(r, null);
  }
  expect(r.screen).toEqual({ s: 'end', won: true }); expect(R.ending(r)).toBe('clean'); expect(m.maxMutation).toBe(1);
});
