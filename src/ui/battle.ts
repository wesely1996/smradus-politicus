import { CARDS } from '../content/cards';
import { enemy } from '../content/enemies';
import { choose } from '../engine/ai';
import {
  act, atkOf, boil, canAttackWith, canBlock, canPlay, costOf, def, findUnit, hpOf, isMoon, needsTarget, targetsFor,
} from '../engine/battle';
import type { Action, GameEvent, Keyword, State, Unit } from '../engine/types';
import { cardName, cardText, L, t, type UiKey } from '../i18n';
import { finishBattle, JOURNAL_LINES } from '../run';
import { cardArt, face, ICON, SCENE } from './art';
import { bar, btn, card, keywordTips } from './bits';
import type { App } from './main';
import { play } from './sound';

/** Everything about the battle that is on screen but not in the rules. */
interface View {
  sel: number | null; swap: Set<number>; attackers: Set<number>; blocks: Map<number, number>; blocker: number | null;
  inspect: string | null; shown: { id: string; side: number } | null; floats: { x: number; y: number; text: string; cls: string }[];
  fresh: Set<number>; hit: Set<number>; pos: Map<number, [number, number]>; banner: string | null; busy: boolean; over: boolean; hints: Set<string>;
}
let v: View = blank();
let battle: State | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
function blank(): View {
  return { sel: null, swap: new Set(), attackers: new Set(), blocks: new Map(), blocker: null, inspect: null, shown: null, floats: [], fresh: new Set(), hit: new Set(), pos: new Map(), banner: null, busy: false, over: false, hints: new Set() };
}
const ROW = [418, 214], W = 158;
const xOf = (i: number, n: number) => 640 + (i - (n - 1) / 2) * W;

export function enterBattle(app: App) {
  if (battle === app.run!.battle && timer) return;
  clearTimeout(timer); timer = undefined;
  if (battle !== app.run!.battle) { battle = app.run!.battle; v = blank(); }
  pump(app);
}
export function leaveBattle() { clearTimeout(timer); timer = undefined; battle = null; }

function wait(app: App, ms: number, f: () => void) {
  clearTimeout(timer);
  timer = setTimeout(() => { timer = undefined; if (battle && app.run?.battle === battle) f(); }, ms * app.speed);
}

/** Turn engine events into things to look at. Returns how long to linger. */
function digest(s: State, evs: GameEvent[]): number {
  v.floats = []; v.fresh.clear(); v.hit.clear(); v.banner = null; v.shown = null;
  let ms = 0;
  const at = (uid?: number, side?: number): [number, number] => (uid !== undefined && v.pos.get(uid)) || (side === 1 ? [1120, 120] : [130, 560]);
  const put = (e: GameEvent, text: string, cls: string) => { const [x, y] = at(e.uid, e.side); const n = v.floats.filter(f => f.x === x).length; v.floats.push({ x, y: y - n * 30, text, cls }); };
  for (const e of evs) switch (e.t) {
    case 'play': v.shown = { id: e.id!, side: e.side! }; play('card'); if (e.side === 1) ms = Math.max(ms, 1350); break;
    case 'summon': v.fresh.add(e.uid!); break;
    case 'dmg': put(e, `-${e.n}`, 'bad'); v.hit.add(e.uid!); play('hit'); ms = Math.max(ms, 700); break;
    case 'face': put(e, e.n ? `-${e.n}` : t('blocked'), e.n ? 'bad big' : 'dim'); if (e.n) play('hit'); ms = Math.max(ms, 850); break;
    case 'heal': put(e, `+${e.n}`, 'good'); ms = Math.max(ms, 450); break;
    case 'die': put(e, '✕', 'bad'); ms = Math.max(ms, 700); break;
    case 'expose': if (e.n) { put(e, `${t('monopoly')} -${e.n}`, 'gold'); play('whistle'); } ms = Math.max(ms, 500); break;
    case 'monopoly': put(e, `${t('monopoly')} +${e.n}`, 'bad'); ms = Math.max(ms, 600); break;
    case 'level': put(e, t('levelAt'), 'gold'); play('crowd'); ms = Math.max(ms, 1000); break;
    case 'shield': put(e, L().keywords.shielded[0], 'dim'); break;
    case 'rise': put(e, L().keywords.rise[0], 'dim'); ms = Math.max(ms, 600); break;
    case 'reveal': put(e, 'Ph.D.?!', 'gold'); ms = Math.max(ms, 700); break;
    case 'scandal': put(e, `${cardName('scandal')} +${e.n}`, 'bad'); break;
    case 'steal': put(e, cardName('switcher'), 'bad'); ms = Math.max(ms, 900); break;
    case 'cancel': v.banner = `${cardName(e.id!)} ✕`; ms = Math.max(ms, 900); break;
    case 'attack': play('drum'); break;
    case 'moon': v.banner = t('moon'); ms = Math.max(ms, 900); break;
    case 'phase': v.banner = t(`settingsHeadphase${e.n}` as UiKey); play('shady'); ms = Math.max(ms, 1500); break;
    case 'round': {
      const b = boil(e.n!);
      v.banner = `${t('round', { n: e.n! })}: ${b ? t(b >= 3 ? 'boilingLoud' : 'boiling', { n: b }) : t(e.side === 0 ? 'yourAttack' : 'theirAttack')}`;
      ms = Math.max(ms, 900); break;
    }
  }
  s.events = [];
  return ms;
}

function doAct(app: App, side: 0 | 1, a: Action) {
  const s = battle!;
  if (!act(s, side, a)) return;
  v.sel = null; v.attackers.clear(); v.blocks.clear(); v.blocker = null; v.inspect = null;
  const ms = digest(s, s.events);
  v.busy = true; // before drawing, so buttons are shown disabled while things resolve
  app.save();
  app.render();
  wait(app, Math.max(ms, side === 1 ? 420 : 250), () => { v.busy = false; v.shown = null; v.floats = []; v.fresh.clear(); v.hit.clear(); v.banner = null; pump(app); });
}

function pump(app: App) {
  const s = battle!;
  if (s.phase === 'over') {
    if (!v.over) { v.over = true; play(s.winner === 0 ? 'crowd' : 'lose'); }
    app.render(); return;
  }
  app.render();
  if (s.phase !== 'mulligan' && s.turn === 1 && !v.busy) {
    v.busy = true;
    wait(app, 380, () => { v.busy = false; doAct(app, 1, choose(s, 1)); });
  }
}

// ---------------------------------------------------------------- input

const mine = (s: State) => s.turn === 0 && !v.busy && s.phase !== 'over';

export function battleAction(app: App, name: string, arg: string) {
  const s = battle;
  if (!s) return;
  const uid = Number(arg);
  switch (name) {
    case 'swap': v.swap.has(uid) ? v.swap.delete(uid) : v.swap.add(uid); play('tap'); break;
    case 'start': doAct(app, 0, { t: 'mulligan', uids: [...v.swap] }); return;
    case 'hand': v.sel = v.sel === uid ? null : uid; v.inspect = null; v.blocker = null; v.attackers.clear(); play('tap'); break;
    case 'play': {
      const h = s.players[0].hand.find(x => x.uid === v.sel);
      if (h && mine(s) && canPlay(s, 0, h)) doAct(app, 0, { t: 'play', uid: h.uid });
      return;
    }
    case 'clear': if (!v.sel && !v.inspect && !v.blocker) return; v.sel = null; v.inspect = null; v.blocker = null; break;
    case 'unit': tapUnit(app, s, uid); return;
    case 'main': mainButton(app, s); return;
    case 'info': v.inspect = v.inspect === 'enemy' ? null : 'enemy'; v.sel = null; break;
    case 'done': finishBattle(app.run!, app.meta); leaveBattle(); app.go(); return;
  }
  app.render();
}

function tapUnit(app: App, s: State, uid: number) {
  const u = findUnit(s, uid);
  if (!u) return;
  const h = v.sel !== null ? s.players[0].hand.find(x => x.uid === v.sel) : undefined;
  if (h && mine(s) && canPlay(s, 0, h) && needsTarget(def(h.id)) && targetsFor(s, 0, def(h.id)).includes(u)) {
    doAct(app, 0, { t: 'play', uid: h.uid, target: uid });
    return;
  }
  v.sel = null; v.inspect = `u${uid}`; play('tap');
  if (mine(s)) {
    if (s.phase === 'main' && u.side === 0 && canAttackWith(s, 0).includes(u)) {
      v.attackers.has(uid) ? v.attackers.delete(uid) : v.attackers.add(uid);
    }
    if (s.phase === 'block') {
      const attacker = s.combat!.some(p => p.a === uid);
      if (u.side === 0) {
        for (const [a, b] of v.blocks) if (b === uid) v.blocks.delete(a);
        v.blocker = v.blocker === uid || u.stunned ? null : uid;
      } else if (attacker && v.blocker !== null) {
        if (canBlock(u, findUnit(s, v.blocker)!)) { v.blocks.set(uid, v.blocker); v.blocker = null; }
      } else if (attacker) v.blocks.delete(uid);
    }
  }
  app.render();
}

function mainButton(app: App, s: State) {
  if (!mine(s)) return;
  if (s.phase === 'block') { doAct(app, 0, { t: 'block', pairs: Object.fromEntries(v.blocks) }); return; }
  if (s.phase === 'main' && v.attackers.size) { doAct(app, 0, { t: 'attack', units: s.players[0].board.filter(u => v.attackers.has(u.uid)).map(u => u.uid) }); return; }
  doAct(app, 0, { t: 'pass' });
}
export function battleKey(app: App, k: string) {
  if (k === 'Escape') battleAction(app, 'clear', '');
  if (k === ' ' && battle) battle.phase === 'over' ? battleAction(app, 'done', '') : battle.phase === 'mulligan' ? battleAction(app, 'start', '') : mainButton(app, battle);
}

// ---------------------------------------------------------------- drawing

function unitHtml(s: State, u: Unit, x: number, y: number, cls: string): string {
  const f = u.fake, a = f ? f[0] : atkOf(u), h = f ? f[1] : hpOf(u), d = def(u.id);
  const show: Keyword[] = [...new Set([...u.kws, ...u.tKws])].filter(k => k !== 'shielded') as Keyword[];
  v.pos.set(u.uid, [x, y]);
  return `<button class="pawn side${u.side} ${d.leader ? 'leader' : ''} ${u.shield ? 'shielded' : ''} ${u.stunned ? 'stunned' : ''} ${v.fresh.has(u.uid) ? 'fresh' : ''} ${v.hit.has(u.uid) ? 'hit' : ''} ${u.leveled ? 'leveled' : ''} ${cls}"
    style="left:${x}px;top:${y}px" data-a="b.unit:${u.uid}" aria-label="${cardName(u.id)} ${a}/${h}">
    <span class="art">${cardArt(u.id)}</span><span class="uname">${cardName(u.id)}</span>
    ${show.length ? `<span class="ukw">${show.map(k => L().keywords[k][0]).join(' · ')}</span>` : ''}
    ${u.equip.length ? `<span class="ueq">${u.equip.map(e => `<span class="eqpic" title="${cardName(e)}">${cardArt(e)}</span>`).join('')}</span>` : ''}
    <span class="atk ${!f && a > (d.atk ?? 0) ? 'up' : ''}">${a}</span><span class="hp ${!f && u.dmg ? 'down' : !f && h > (d.hp ?? 0) ? 'up' : ''}">${h}</span>${f ? '<span class="seal">?</span>' : ''}
  </button>`;
}

function hint(s: State): string {
  if (!CARDS || s.enemyId !== 'tutorial' || s.phase === 'over') return '';
  if (s.phase === 'mulligan') return t('tut_mulligan');
  if (s.turn !== 0 || v.busy) return '';
  if (s.phase === 'block') return t('tut_block');
  const can = s.players[0].hand.some(h => canPlay(s, 0, h) && def(h.id).type !== 'diffusion');
  if (canAttackWith(s, 0).length && !can) return t('tut_attack');
  if (can) return s.token === 1 && s.round < 4 ? t('tut_wait') : t('tut_play');
  return t('tut_pass');
}

function prompt(s: State): string {
  if (s.phase === 'over') return '';
  if (s.turn === 1 || v.busy) return s.turn === 1 ? t('thinking') : '';
  const h = v.sel !== null ? s.players[0].hand.find(x => x.uid === v.sel) : undefined;
  if (h && canPlay(s, 0, h) && needsTarget(def(h.id)) && targetsFor(s, 0, def(h.id)).length) return t('pickTarget');
  if (s.phase === 'respond') return t('respondTo', { card: cardName(s.pending!.id) });
  if (s.phase === 'block') return t('pickBlock');
  if (s.phase === 'clash') return t('clashAsk');
  if (canAttackWith(s, 0).length) return t('pickAttackers');
  return t('yourTurn');
}
function mainLabel(s: State): string {
  if (s.phase === 'block') return v.blocks.size ? t('confirmBlock', { n: v.blocks.size }) : t('noBlock');
  if (s.phase === 'respond') return t('letIt');
  if (s.phase === 'clash') return t('fight');
  if (v.attackers.size) return t('attackBtn', { n: v.attackers.size });
  return s.passes > 0 ? t('endRound') : t('pass');
}

function detail(s: State): string {
  if (v.inspect === 'enemy') {
    const p = L().passives[s.passive];
    return `<aside class="detail paper"><h3>${L().enemies[s.enemyId][0]}</h3><p class="quote">${L().enemies[s.enemyId][1]}</p><p><b>${p[0]}</b> ${p[1]}</p>
      ${s.passive === 'azdaja' ? `<p>${t(`settingsHeadphase${s.headPhase}` as UiKey)}</p>` : ''}<p>${t('h3')}</p></aside>`;
  }
  const u = v.inspect?.startsWith('u') ? findUnit(s, Number(v.inspect.slice(1))) : undefined;
  if (u) {
    const kws = [...u.kws, ...u.tKws, ...(u.shield ? ['shielded' as Keyword] : [])];
    return `<aside class="detail">${card(u.id, { big: true })}<div class="tips paper">${u.fake ? `<p><b>${t('faceUpFake')}</b></p>` : ''}${keywordTips(kws)}${u.equip.map(e => `<p><b>${cardName(e)}</b> ${cardText(e)}</p>`).join('')}</div></aside>`;
  }
  const h = v.sel !== null ? s.players[0].hand.find(x => x.uid === v.sel) : undefined;
  if (!h) return '';
  const d = def(h.id), ok = mine(s) && canPlay(s, 0, h), needs = needsTarget(d) && targetsFor(s, 0, d).length > 0;
  return `<aside class="detail">${card(h.id, { big: true, cost: costOf(s, 0, h.id) })}<div class="tips paper">${keywordTips(d.kws ?? [])}${d.race === 'corrupt' ? `<p class="warn">${t('dirtyNote')}</p>` : ''}</div>
    ${ok && !needs ? btn(t('playCard'), 'b.play', 'primary') : ''}${ok && needs ? `<div class="btn ghost">${t('pickTarget')}</div>` : ''}</aside>`;
}

export function battleHtml(app: App): string {
  const s = battle ?? app.run!.battle!, [me, foe] = s.players, e = enemy(s.enemyId), info = L().enemies[s.enemyId];
  const selected = v.sel !== null ? me.hand.find(h => h.uid === v.sel) : undefined;
  const targets = selected && mine(s) && canPlay(s, 0, selected) ? targetsFor(s, 0, def(selected.id)) : [];
  const ready = mine(s) ? canAttackWith(s, 0) : [];
  let units = '', lines = '';
  s.players.forEach((p, side) => p.board.forEach((u, i) => {
    const fighting = s.combat?.some(c => c.a === u.uid) || v.attackers.has(u.uid);
    const x = xOf(i, p.board.length), y = ROW[side] + (fighting ? (side ? 22 : -22) : 0);
    units += unitHtml(s, u, x, y, `${fighting ? 'fighting' : ''} ${targets.includes(u) ? 'target' : ''} ${ready.includes(u) ? 'ready' : ''} ${v.blocker === u.uid ? 'picked' : ''} ${s.phase === 'block' && mine(s) && u.side === 0 && !u.stunned ? 'ready' : ''}`);
  }));
  const pairs: [number, number][] = s.phase === 'block' ? [...v.blocks] : (s.combat ?? []).filter(c => c.b !== null && c.b > 0).map(c => [c.a, c.b!]);
  for (const [a, b] of pairs) { const p = v.pos.get(a), q = v.pos.get(b); if (p && q) lines += `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>`; }
  const n = me.hand.length, step = Math.min(118, 760 / Math.max(1, n));
  const hand = me.hand.map((h, i) => {
    const off = i - (n - 1) / 2;
    return `<div class="slot ${h.uid === v.sel ? 'up' : ''}" style="left:${640 + off * step}px;top:${h.uid === v.sel ? 520 : 548 + Math.abs(off) * 5}px;transform:translateX(-50%) rotate(${h.uid === v.sel ? 0 : off * 2.2}deg);z-index:${h.uid === v.sel ? 40 : 20 + i}">
      ${card(h.id, { act: `b.hand:${h.uid}`, cost: costOf(s, 0, h.id), cls: mine(s) && canPlay(s, 0, h) ? 'can' : '' })}</div>`;
  }).join('');
  const energy = `<div class="energy" title="${t('mana')}"><b>${me.mana}</b><span>${t('mana')}</span></div><div class="bank" title="${t('bank')}">${[0, 1, 2].map(i => `<i class="${i < me.bank ? 'on' : ''}"></i>`).join('')}<span>${t('bank')}</span></div>`;
  const pendingCard = s.phase === 'respond' && s.pending ? s.pending.id : v.shown?.side === 1 ? v.shown.id : null;
  const h = hint(s), pr = prompt(s);

  const mull = s.phase === 'mulligan' ? `<div class="veil"><div class="mull"><h2>${t('mulliganTitle')}</h2><p>${t('mulliganText')}</p>
      <div class="row">${me.hand.map(c => card(c.id, { big: true, act: `b.swap:${c.uid}`, cls: v.swap.has(c.uid) ? 'swapped' : '' })).join('')}</div>
      ${e.kind !== 'tutorial' && (app.meta.journal[e.look] ?? 0) >= JOURNAL_LINES ? `<p>${t('enemyHand')}: <b>${foe.hand.map(c => cardName(c.id)).join(', ')}</b></p>` : ''}
      ${btn(v.swap.size ? t('swap', { n: v.swap.size }) : t('keep'), 'b.start', 'primary')}</div></div>` : '';
  const over = s.phase === 'over' && v.over ? `<div class="veil"><div class="paper verdict"><h2>${t(s.winner === 0 ? 'victory' : 'defeat')}</h2>${btn(t('continue'), 'b.done', 'primary')}</div></div>` : '';

  return `<div class="battle ${isMoon(s) && s.passive === 'vukodlak' ? 'moonlit' : ''}" data-a="b.clear">
    <div class="backdrop world" style="background-image:url(${SCENE[app.run!.act === 0 ? 'table' : 'hall']})"></div><div class="felt"></div>
    <svg class="lines" viewBox="0 0 1280 720">${lines}</svg>
    <button class="foe" data-a="b.info"><span class="pic">${face(e.look)}</span></button>
    <div class="foebox"><h3>${info[0]}</h3>${bar(t('grip'), foe.face, foe.maxFace, 'grip')}
      <div class="mono" title="${t('monopoly')}"><span>${t('monopoly')}</span>${[0, 1, 2, 3, 4].map(i => `<i class="${i < foe.monopoly ? 'on' : ''}"></i>`).join('')}</div></div>
    <div class="foehand">${foe.hand.map((_, i) => `<i style="left:${i * 22}px;transform:rotate(${(i - 3) * 4}deg)"></i>`).join('')}<span>${t('mana')} ${Math.max(0, foe.mana)}</span></div>
    ${units}
    <div class="roundbox">${s.round ? t('round', { n: s.round }) : ''}</div>
    ${s.phase !== 'mulligan' ? `<div class="token side${s.token} ${s.attacked ? 'used' : ''}" title="${t(s.token === 0 ? 'yourAttack' : 'theirAttack')}">${ICON.megaphone}</div>` : ''}
    <div class="mebox"><span class="pic">${face('student')}</span>${bar(t('trust'), me.face, me.maxFace, 'trust')}</div>${energy}
    <div class="piles">${t('deck')} ${me.deck.length} · ${t('discard')} ${me.discard.length}</div>
    ${hand}
    <div class="control"><p>${pr}</p>${s.phase !== 'mulligan' && s.phase !== 'over' ? `<button class="btn primary main ${v.attackers.size || v.blocks.size ? 'hot' : ''}" data-a="b.main" ${mine(s) ? '' : 'disabled'}>${mainLabel(s)}</button>` : ''}</div>
    ${pendingCard ? `<div class="shown">${card(pendingCard, { big: true })}</div>` : ''}
    ${v.floats.map(f => `<span class="float ${f.cls}" style="left:${f.x}px;top:${f.y}px">${f.text}</span>`).join('')}
    ${v.banner ? `<div class="banner">${v.banner}</div>` : ''}
    ${detail(s)}${mull}${over}${h ? `<div class="hint paper">${h}</div>` : ''}
  </div>`;
}
