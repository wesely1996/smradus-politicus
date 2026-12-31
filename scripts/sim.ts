/** Plays whole runs with the AI on both sides: npm run sim -- [runs] [clean|greedy] [mutation] */
import { CARDS } from '../src/content/cards';
import { enemy } from '../src/content/enemies';
import { event } from '../src/content/events';
import { choose } from '../src/engine/ai';
import { act } from '../src/engine/battle';
import * as R from '../src/run';

const N = Number(process.argv[2] ?? 100), style = process.argv[3] ?? 'clean', mutation = Number(process.argv[4] ?? 0);
const base = Number(process.argv[5] ?? 0);
const died: Record<string, number> = {}, rounds: Record<string, number[]> = {}, lost: Record<string, number[]> = {};
let won = 0, deckSize = 0, sup = 0, battles = 0, actions = 0;
const worth = (id: string) => {
  const d = CARDS[id];
  return (d.leader ? 6 : 0) + d.rarity * 1.5 + ((d.atk ?? 1) + (d.hp ?? 1)) / Math.max(1, d.cost) + (d.type === 'unit' ? 1.5 : 0) + (d.race === 'corrupt' ? 5 : 0);
};
const bestOf = (a: string[]) => [...a].sort((x, y) => worth(y) - worth(x))[0] ?? null;

for (let i = 0; i < N; i++) {
  const meta = R.newMeta(); meta.tutorialDone = true; meta.tier = 1;
  const r = R.newRun((base + i) * 9973 + 5, meta, mutation);
  let last = '';
  for (let g = 0; g < 400 && r.screen.s !== 'end'; g++) {
    const s = r.screen;
    switch (s.s) {
      case 'map': {
        const o = R.reachable(r).map(id => r.map[id]);
        const score = (t: R.NodeType) => ({ plenum: r.trust < r.maxTrust * 0.6 ? 6 : 1, shop: r.donations > 45 ? 4 : 1, battle: 3, elite: r.trust > 15 ? 3.5 : 0, event: 2.5, temptation: 2.4, solemn: 0, boss: 0 })[t];
        R.enter(r, o.sort((a, b) => score(b.type) - score(a.type))[0].id); break;
      }
      case 'battle': {
        const b = r.battle!, before = r.trust; last = s.enemy;
        for (let k = 0; k < 3000 && b.phase !== 'over'; k++) {
          if (b.turn === 0) actions++;
          if (!act(b, b.turn, choose(b, b.turn))) throw new Error('illegal move in ' + b.phase);
          b.events = [];
        }
        if (b.phase !== 'over') throw new Error('endless battle');
        battles++;
        (rounds[last] ??= []).push(b.round); (lost[last] ??= []).push(before - b.players[0].face);
        R.finishBattle(r, meta); break;
      }
      case 'reward': R.takeReward(r, bestOf(s.leaders) ?? bestOf(s.cards)); break;
      case 'choose': R.pickChosen(r, bestOf(s.cards)); break;
      case 'remove': { const w = [...r.deck.keys()].sort((a, b) => worth(r.deck[a]) - worth(r.deck[b])); R.removeCard(r, w[0]); break; }
      case 'event': {
        if (s.result) { R.toMap(r); break; }
        const e = event(s.id), ok = e.options.filter(o => (o.cost ?? 0) <= r.donations);
        R.chooseOption(r, e.kind === 'temptation' ? (style === 'greedy' ? 'take' : 'refuse') : ok[i % ok.length].id); break;
      }
      case 'shop':
        if (r.trust < r.maxTrust - 5) R.shopHeal(r);
        s.items.map((x, k) => ({ x, k })).sort((a, b) => worth(b.x.id) - worth(a.x.id)).forEach(({ x, k }) => { if (!x.corrupt || style === 'greedy') R.buy(r, k); });
        R.toMap(r); break;
      case 'plenum':
        if (s.result) R.toMap(r); else R.plenum(r, r.trust < r.maxTrust * 0.75 ? 'rest' : 'remove'); break;
      case 'solemn': R.toMap(r); break;
      case 'bracket': s.cheats.forEach(c => R.blockCheat(r, c.id)); R.startMatch(r); break;
    }
  }
  const e = r.screen as { s: string; won?: boolean };
  if (e.s !== 'end') throw new Error('run did not end: ' + e.s);
  if (e.won) { won++; deckSize += r.deck.length; sup += r.supporters; } else died[last] = (died[last] ?? 0) + 1;
}
const avg = (a: number[]) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
console.log(`${style} mutation ${mutation}: ${won}/${N} runs won (${((won / N) * 100).toFixed(0)}%), ${(battles / N).toFixed(1)} battles and ${(actions / N).toFixed(0)} decisions per run`);
if (won) console.log(`  winners: deck ${(deckSize / won).toFixed(1)}, supporters ${(sup / won).toFixed(0)}`);
for (const id of Object.keys(rounds)) console.log(`  ${id.padEnd(10)} ${enemy(id).kind.padEnd(7)} fought ${String(rounds[id].length).padStart(4)}  killed ${String(died[id] ?? 0).padStart(3)}  rounds ${avg(rounds[id])}  trust lost ${avg(lost[id])}`);
