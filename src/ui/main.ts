import './style.css';
import { CARDS } from '../content/cards';
import { enemy, RACES } from '../content/enemies';
import { event, type Outcome } from '../content/events';
import { KOSOVO, OUTLINE } from '../content/outline';
import { cardName, L, t, type UiKey } from '../i18n';
import * as R from '../run';
import { face, ICON, SCENE, sketch } from './art';
import { battleAction, battleHtml, battleKey, enterBattle, leaveBattle } from './battle';
import { bar, btn, card } from './bits';
import { play, setMuted } from './sound';
import { canSave, loadMeta, loadRun, saveMeta, saveRun } from './store';

type Overlay = 'journal' | 'deck' | 'help' | null;
export interface App {
  run: R.Run | null; meta: R.Meta; speed: number;
  render(): void; go(): void; save(): void;
}

const stage = document.getElementById('stage')!, fit = document.getElementById('fit')!;
let title: 'home' | 'faculty' | null = 'home', overlay: Overlay = null, journalAt = 0, mutation = 0, sureAt = 0, solemnLine = 0;
let solemnTimer: ReturnType<typeof setInterval> | undefined;

const app: App = {
  run: loadRun(), meta: loadMeta(), speed: 1,
  render: draw,
  /** Call after the run moved to another screen. */
  go() {
    app.save();
    clearInterval(solemnTimer);
    const s = app.run?.screen.s;
    if (s === 'solemn') {
      solemnLine = 0;
      solemnTimer = setInterval(() => { solemnLine++; draw(); if (solemnLine > 6) clearInterval(solemnTimer); }, 3200);
    }
    if (s === 'battle' && !title) enterBattle(app); else { if (s !== 'battle') leaveBattle(); draw(); }
  },
  save() { saveRun(app.run); saveMeta(app.meta); },
};
setMuted(app.meta.muted);
if (matchMedia('(prefers-reduced-motion: reduce)').matches) document.documentElement.classList.add('calm');

// ---------------------------------------------------------------- shared pieces

function corruptionStage(c: number): UiKey { return c >= 100 ? 'cor100' : c >= 75 ? 'cor75' : c >= 50 ? 'cor50' : c >= 25 ? 'cor25' : 'cor0'; }

function status(r: R.Run): string {
  const c = r.corruption;
  return `<div class="status paper"><div class="me scale${Math.floor(c / 25)}"><span class="pic">${face('student2')}</span></div>
    ${bar(t('trust'), r.trust, r.maxTrust, 'trust')}${bar(t('corruption'), c, 100, 'corr', `${c}`)}<p class="cor ${c >= 25 ? 'warn' : ''}">${t(corruptionStage(c))}</p>
    <dl><dt>${t('donations')}</dt><dd>${r.donations}</dd><dt>${t('supporters')}</dt><dd>${r.supporters}</dd></dl>
    ${btn(`${t('deck')} (${r.deck.length})`, 'deck')}${btn(t('journal'), 'journal')}${btn(t('back'), 'home', 'ghost')}</div>`;
}
const page = (r: R.Run, cls: string, body: string, scene = 'table') =>
  `<div class="page ${cls}"><div class="backdrop world" style="background-image:url(${SCENE[scene]})"></div>${status(r)}<div class="sheet paper">${body}</div></div>`;

function notice(n: R.Notice): string {
  const v = { n: (n.n ?? 0) > 0 ? `+${n.n}` : String(n.n ?? ''), card: n.id && CARDS[n.id] ? cardName(n.id) : '', what: n.k === 'confessed' ? t(`c_${n.id}` as UiKey) : '' };
  const bad = n.k === 'seed' || (n.k === 'corruption' ? (n.n ?? 0) > 0 : (n.n ?? 0) < 0);
  return `<li class="${bad ? 'warn' : ''}">${t(`g_${n.k}` as UiKey, v)}</li>`;
}
/** Says what an option does. Hidden consequences are only ever hinted at. */
function preview(out: Outcome[]): string {
  const parts = out.filter(o => o.k !== 'seed').map(o => {
    if (o.k === 'card') return t('g_card', { card: cardName(o.id) });
    if (o.k === 'choose') return t('chooseTitle');
    if (o.k === 'remove') return t('removeOne');
    if (o.k === 'leader') return t('takeLeader');
    return 'n' in o ? t(`g_${o.k}` as UiKey, { n: o.n > 0 ? `+${o.n}` : o.n }) : '';
  });
  return parts.join(', ') + (out.some(o => o.k === 'seed') ? ` <em>${t('hidden')}</em>` : '');
}

// ---------------------------------------------------------------- title, journal, deck, help

function homeHtml(): string {
  const r = app.run;
  return `<div class="home"><div class="backdrop" style="background-image:url(${SCENE.title})"></div><div class="titlebox"><h1>${t('title')}</h1><p class="sub">${t('subtitle')}</p>
    <div class="menu">${r && r.screen.s !== 'end' ? btn(t('continueRun'), 'continue', 'primary') + (sureAt ? btn(t('abandonSure'), 'abandon', 'danger') : btn(t('newRun'), 'abandon')) : btn(t('newRun'), 'new', 'primary')}
    ${btn(t('journal'), 'journal')}${btn(t('howto'), 'help')}${btn(t(app.meta.muted ? 'soundOff' : 'soundOn'), 'mute', 'ghost')}</div>${canSave ? '' : `<p>${t('fallback')}</p>`}</div></div>`;
}
function facultyHtml(): string {
  const max = app.meta.maxMutation;
  return `<div class="home"><div class="backdrop dimmed" style="background-image:url(${SCENE.title})"></div><div class="faculty paper"><h2>${t('chooseFaculty')}</h2>
    <div class="row"><div class="fac on"><span class="pic">${face('student2')}</span><h3>${t('drama')}</h3><p>${t('dramaText')}</p></div>
    ${(['law', 'electro', 'agro'] as const).map((f, i) => `<div class="fac off"><span class="pic">${sketch(['gavel', 'laptop', 'tractor'][i])}</span><h3>${t(f)}</h3><p>${t('locked')}</p></div>`).join('')}</div>
    ${max ? `<div class="mut">${Array.from({ length: max + 1 }, (_, i) => btn(String(i), `mut:${i}`, i === mutation ? 'primary' : '')).join('')}<p><b>${t('mutation', { n: mutation })}.</b> ${t(`mutation${mutation}` as UiKey)}</p></div>` : ''}
    <div class="foot">${btn(t('back'), 'home', 'ghost')}${btn(t('begin'), 'begin', 'primary')}</div></div></div>`;
}
function journalHtml(): string {
  const look = RACES[journalAt], known = app.meta.journal[look] ?? 0, j = L().journal[look], keys = ['j_latin', 'j_habitat', 'j_diet', 'j_call', 'j_weak', 'j_note'] as const;
  const p = L().passives[look];
  return `<div class="veil"><div class="book"><nav>${RACES.map((r, i) => `<button class="tab ${i === journalAt ? 'on' : ''}" data-a="jtab:${i}">${app.meta.journal[r] ? L().journal[r][0].split(' ')[0] : '???'}</button>`).join('')}</nav>
    <div class="leaf left"><span class="pic ${known ? '' : 'unknown'}">${face(look)}</span><p class="hand">${known ? p[0] : '?'}</p></div>
    <div class="leaf"><dl>${keys.map((k, i) => `<dt>${t(k)}</dt><dd class="${i < known ? '' : 'black'} ${i === 0 ? 'latin' : ''}">${i < known ? j[i] : t('redacted')}</dd>`).join('')}
    ${known ? `<dt>${t('j_ability')}</dt><dd>${p[1]}</dd>` : ''}</dl><p class="hand">${known >= 6 ? t('complete') : t('unlockHint')}</p></div>
    <button class="close" data-a="shut" aria-label="${t('close')}">✕</button></div></div>`;
}
const deckHtml = (r: R.Run) => `<div class="veil"><div class="deckview"><h2>${t('deck')} (${r.deck.length})</h2><div class="grid">${sorted(r.deck).map(i => card(r.deck[i])).join('')}</div>${btn(t('close'), 'shut', 'primary')}</div></div>`;
const helpHtml = () => `<div class="veil"><div class="paper help"><h2>${t('howto')}</h2><ol>${[1, 2, 3, 4, 5, 6, 7].map(i => `<li>${t(`h${i}` as UiKey)}</li>`).join('')}</ol>
  <div class="kws">${Object.values(L().keywords).map(k => `<p><b>${k[0]}</b> ${k[1]}</p>`).join('')}</div>${btn(t('close'), 'shut', 'primary')}</div></div>`;
const sorted = (d: string[]) => [...d.keys()].sort((a, b) => CARDS[d[a]].cost - CARDS[d[b]].cost || d[a].localeCompare(d[b]));

// ---------------------------------------------------------------- the map

function mapHtml(r: R.Run): string {
  // Serbia is a tall sheet climbed from the bottom, in true proportion. Belgrade is a wide one, read from left to right.
  const geo = (x: number, y: number): [number, number] => (r.act === 0 ? [(x - 18.72) * 222 + 14, (46.32 - y) * 300 + 20] : [x * 16 - 100, (y - 13) * 6.9 + 48]);
  const g = (x: number, y: number) => geo(x, y).map(Math.round).join(' '), [wide, tall] = r.act === 0 ? [1000, 1400] : [1560, 604];
  const shape = (ps: [number, number][]) => `M${ps.map(p => geo(p[0], p[1]).map(x => x.toFixed(0)).join(' ')).join('L')}Z`;
  const next = R.reachable(r);
  let lines = '';
  for (const n of r.map) for (const m of n.next) {
    const [a, b] = geo(n.x, n.y), [c, d] = geo(r.map[m].x, r.map[m].y), k = r.path.indexOf(n.id), done = k >= 0 && r.path[k + 1] === m;
    lines += `<path d="M${a} ${b}Q${(a + c) / 2 + (d - b) * 0.08} ${(b + d) / 2 - (c - a) * 0.08} ${c} ${d}" class="${done ? 'done' : r.at === n.id ? 'open' : ''}"/>`;
  }
  const land = r.act === 0
    ? `<path class="land" d="${shape(OUTLINE)}"/><path class="land" d="${shape(KOSOVO)}"/>
       <filter id="wet" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence baseFrequency=".035" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="9"/></filter>
       <g class="stain" transform="translate(${g(20.95, 42.5)}) scale(1.55)" filter="url(#wet)"><path fill-rule="evenodd" d="M-78 0a78 78 0 1 0 156 0a78 78 0 1 0 -156 0ZM-69 -2a70 70 0 1 0 140 0a70 70 0 1 0 -140 0Z"/>
       <path fill-rule="evenodd" d="M-74 2a75 75 0 1 0 150 0a75 75 0 1 0 -150 0ZM-73 0a74 74 0 1 0 148 0a74 74 0 1 0 -148 0Z"/>
       <path d="M44 55Q66 48 70 66T58 92Q46 96 45 80T44 55Z"/><circle cx="82" cy="84" r="7"/><circle cx="98" cy="66" r="3.5"/><circle cx="72" cy="104" r="3"/><circle cx="-88" cy="-44" r="5"/><circle cx="-99" cy="-30" r="2.5"/><circle cx="16" cy="22" r="4"/><circle cx="28" cy="12" r="2"/></g>`
    : `<path class="river" d="M${g(-6, 9)}Q${g(17, 9)} ${g(25, 4)}T${g(50, 17)}Q${g(55, 21)} ${g(64, 14)}T${g(106, 12)}"/><path class="river thin" d="M${g(-6, 87)}Q${g(12, 76)} ${g(20, 80)}T${g(37, 64)}Q${g(40, 43)} ${g(50, 18)}"/>
       <text class="scribble" transform="translate(${g(11, 10)}) rotate(-4)">Dunav</text><text class="scribble" transform="translate(${g(8, 80)}) rotate(-13)">Sava</text>`;
  const nodes = r.map.map(n => {
    const [x, y] = geo(n.x, n.y), can = next.includes(n.id), been = r.path.includes(n.id);
    return `<button class="node ${n.type} ${can ? 'can' : ''} ${been ? 'been' : ''} ${n.id === r.at ? 'here' : ''}" style="left:${x}px;top:${y}px" data-a="node:${n.id}" ${can ? '' : 'disabled'} title="${t(`n_${n.type}` as UiKey)}">
      <span class="ico">${ICON[n.type]}</span><span class="place">${L().places[n.place]}</span></button>`;
  }).join('');
  const types = [...new Set(r.map.map(n => n.type))];
  return `<div class="page mapview"><div class="backdrop world" style="background-image:url(${SCENE.title})"></div>${status(r)}
    <div class="chart paper"><header><h2>${t(r.act === 0 ? 'mapSerbia' : 'mapBelgrade')}</h2><p class="hand">${t('mapHint')}</p></header>
    <div class="scroller ${r.act ? 'across' : ''}" data-at="${r.act}/${r.at}"><div class="land-wrap" style="width:${wide}px;height:${tall}px"><svg viewBox="0 0 ${wide} ${tall}">${land}${lines}</svg>${nodes}${r.act === 0 ? `<p class="hand coffee">${t('coffee')}</p>` : ''}</div></div>
    <div class="legend">${types.map(x => `<span><i>${ICON[x]}</i>${t(`n_${x}` as UiKey)}</span>`).join('')}</div></div></div>`;
}

// ---------------------------------------------------------------- the other screens

function screenHtml(r: R.Run): string {
  const s = r.screen;
  switch (s.s) {
    case 'map': return mapHtml(r);
    case 'battle': {
      const said = s.revealed.map(x => `<p>${t(`s_${x}` as UiKey)}</p>`).join('');
      return battleHtml(app) + (said && r.battle!.phase === 'mulligan' ? `<div class="reveal paper">${said}</div>` : '');
    }
    case 'reward':
      return page(r, 'reward', `<h2>${t('reward')}</h2><p>${t('rewardGain', { d: s.donations, s: s.supporters })}</p>
        ${s.leaders.length ? `<h3>${t('takeLeader')}</h3><div class="row">${s.leaders.map(id => card(id, { big: true, act: `take:${id}` })).join('')}</div>` : `<h3>${t('takeOne')}</h3><div class="row">${s.cards.map(id => card(id, { big: true, act: `take:${id}` })).join('')}</div>`}
        <div class="foot">${btn(t('skip'), s.leaders.length && s.cards.length ? 'skipleader' : 'take:', 'ghost')}</div>`);
    case 'choose': return page(r, 'reward', `<h2>${t('chooseTitle')}</h2><div class="row">${s.cards.map(id => card(id, { big: true, act: `chosen:${id}` })).join('')}</div><div class="foot">${btn(t('skip'), 'chosen:', 'ghost')}</div>`);
    case 'remove': return page(r, 'removal', `<h2>${t('removeTitle')}</h2><div class="grid">${sorted(r.deck).map(i => card(r.deck[i], { act: `drop:${i}` })).join('')}</div><div class="foot">${btn(t('keepAll'), 'drop:', 'ghost')}</div>`);
    case 'event': {
      const e = event(s.id), w = L().events[s.id];
      return page(r, `event ${e.source ?? ''}`, `${e.source ? `<span class="tag">${t(e.source)}</span>` : ''}<h2>${w.title}</h2><p class="story">${w.text}</p>
        ${s.result ? `<ul class="notes">${s.result.map(notice).join('')}</ul>${btn(t('continue'), 'tomap', 'primary')}`
        : `<div class="options">${e.options.map(o => `<button class="option" data-a="opt:${o.id}" ${(o.cost ?? 0) > r.donations ? 'disabled' : ''}><b>${w.options[o.id]}</b><span>${preview(o.out)}${o.cost ? ` (${t('cost', { n: o.cost })})` : ''}</span></button>`).join('')}</div>`}`, r.act ? 'hall' : 'table');
    }
    case 'shop':
      return page(r, 'shop', `<h2>${t('shop')}</h2><p>${t('shopText')}</p><div class="row wares">${s.items.map((it, i) => `<div class="ware ${it.corrupt ? 'shady' : ''}">${it.corrupt ? `<span class="tag">${t('underCounter')}</span>` : ''}
        ${it.sold || it.price > r.donations || !R.canAdd(r, it.id) ? card(it.id, { cls: 'nope' }) : card(it.id, { act: `buy:${i}` })}<b>${it.sold ? t('sold') : it.corrupt ? t('free') : it.price}</b></div>`).join('')}</div>
        <div class="foot">${btn(`${t('heal5')} (${R.HEAL_PRICE})`, 'heal', '', s.healed || r.donations < R.HEAL_PRICE)}${btn(`${t('removeOne')} (${R.REMOVE_PRICE})`, 'shopdrop', '', s.removed || r.donations < R.REMOVE_PRICE)}${btn(t('leave'), 'tomap', 'primary')}</div>`);
    case 'plenum':
      return page(r, 'event', `<h2>${t('plenum')}</h2><p class="story">${t('plenumText')}</p>${s.result ? `<ul class="notes">${s.result.map(notice).join('')}</ul>${btn(t('continue'), 'tomap', 'primary')}`
        : `<div class="options"><button class="option" data-a="plenum:rest"><b>${t('rest')}</b><span>${t('restText')}</span></button><button class="option" data-a="plenum:remove"><b>${t('removeOne')}</b><span>${t('removeText')}</span></button>
        <button class="option" data-a="plenum:confess" ${r.corruption || r.seeds.length ? '' : 'disabled'}><b>${t('confess')}</b><span>${r.corruption || r.seeds.length ? t('confessText', { n: R.confessCost(r) }) : t('confessNone')}</span></button></div>`}`);
    case 'solemn': {
      const m = L().solemn[s.id], all = solemnLine > m.lines.length;
      return `<div class="vigil" data-a="hush"><div class="candle"><i></i></div><h2>${m.date}</h2>${m.lines.map((x, i) => `<p class="${i < solemnLine + 1 ? 'on' : ''}">${x}</p>`).join('')}
        <p class="now ${solemnLine >= m.lines.length ? 'on' : ''}">${m.now}</p><div class="${all ? 'on' : ''} foot">${btn(t('continue'), 'tomap', 'quiet', !all)}</div></div>`;
    }
    case 'bracket': {
      const names = ['quarter', 'semi', 'final'] as const, ids = ['returning', 'moderator', 'azdaja'];
      return page(r, 'bracket', `<h2>${t('bracket')}</h2><div class="rounds">${ids.map((id, i) => `<div class="match ${i === r.round ? 'now' : i < r.round ? 'past' : ''}"><span class="pic">${face(enemy(id).look)}</span><b>${t(names[i])}</b><span>${L().enemies[id][0]}</span></div>`).join('')}</div>
        <h3>${t('cheats')}</h3><div class="cheats">${s.cheats.map(c => `<div class="${c.blocked ? 'ok' : ''}"><span>${t(`cheat_${c.id}` as UiKey)}</span>${c.blocked ? `<b>${t('blocked')}</b>` : btn(t('block', { n: R.monitorCost(r) }), `stop:${c.id}`, '', r.supporters < R.monitorCost(r))}</div>`).join('')}</div>
        <p>${t('benchHelp')}</p><div class="chips">${sorted(r.deck).map(i => `<button data-a="bench:${i}">${CARDS[r.deck[i]].cost} ${cardName(r.deck[i])}</button>`).join('')}</div>
        ${r.bench.length ? `<h3>${t('bench')}</h3><div class="chips off">${sorted(r.bench).map(i => `<button data-a="unbench:${i}">${CARDS[r.bench[i]].cost} ${cardName(r.bench[i])}</button>`).join('')}</div>` : ''}
        <div class="foot">${btn(t('toMatch'), 'match', 'primary')}</div>`, 'hall');
    }
    case 'end': {
      const e = R.ending(r), w = L().endings[e];
      return `<div class="home end ${e}"><div class="backdrop" style="background-image:url(${SCENE.title})"></div><div class="paper verdict wide"><h2>${w.title}</h2>${w.text.split('\n\n').map(x => `<p>${x}</p>`).join('')}
        ${s.won ? `<h3>${t('share', { p: R.voteShare(r).toFixed(1) })}</h3>` : ''}<p class="hand">${t('stats', { b: r.stats.battles, e: r.stats.exposed, r: r.stats.refused, t: r.stats.taken })}</p>
        ${s.won && r.mutation < 5 ? `<p>${t('newMutation', { n: r.mutation + 1 })}</p>` : ''}${btn(t('again'), 'finish', 'primary')}</div></div>`;
    }
  }
}

/** Every scrolling area moves along one axis only. */
const axis = (el: HTMLElement) => (el.classList.contains('across') ? 'scrollLeft' : 'scrollTop');

function draw() {
  const r = app.run;
  const old = stage.querySelector<HTMLElement>('.scroller'), mapAt = old?.dataset.at, mapTop = old ? old[axis(old)] : 0;
  const scroll = stage.querySelector('.sheet')?.scrollTop ?? 0, before = stage.dataset.view;
  const view = title ?? r?.screen.s ?? 'home';
  stage.style.setProperty('--b', String(r && !title ? R.brightness(r) : 0.5));
  stage.innerHTML = (title === 'home' || (!title && !r) ? homeHtml() : title === 'faculty' ? facultyHtml() : screenHtml(r!))
    + (overlay === 'journal' ? journalHtml() : overlay === 'deck' && r ? deckHtml(r) : overlay === 'help' ? helpHtml() : '');
  stage.dataset.view = view;
  const sh = stage.querySelector('.sheet');
  if (sh && before === view) sh.scrollTop = scroll;
  const map = stage.querySelector<HTMLElement>('.scroller');
  if (map) {
    // A fresh position starts with the choices at the near edge of the view, so what lies ahead shows beyond them.
    const side = axis(map) === 'scrollLeft', at = [...map.querySelectorAll<HTMLElement>('.node.can')].map(n => (side ? n.offsetLeft : n.offsetTop));
    map[axis(map)] = map.dataset.at === mapAt ? mapTop : (Math.min(...at) + Math.max(...at)) / 2 - (side ? map.clientWidth * 0.3 : map.clientHeight * 0.6);
  }
}

// ---------------------------------------------------------------- input

const sound = (k: Parameters<typeof play>[0]) => play(k);
const onRun = (f: (r: R.Run) => void) => { if (app.run) { f(app.run); app.go(); } };
const ACTIONS: Record<string, (arg: string) => void> = {
  home: () => { title = 'home'; overlay = null; sureAt = 0; leaveBattle(); draw(); },
  continue: () => { title = null; app.go(); },
  new: () => { title = 'faculty'; mutation = Math.min(mutation, app.meta.maxMutation); draw(); },
  abandon: () => { if (sureAt) { sureAt = 0; app.run = null; app.save(); title = 'faculty'; } else sureAt = 1; draw(); },
  mut: a => { mutation = Number(a); draw(); },
  begin: () => { app.run = R.newRun((Math.random() * 2 ** 31) | 0, app.meta, mutation); title = null; sound('crowd'); app.go(); },
  journal: () => { overlay = 'journal'; draw(); }, deck: () => { overlay = 'deck'; draw(); }, help: () => { overlay = 'help'; draw(); }, shut: () => { overlay = null; draw(); },
  jtab: a => { journalAt = Number(a); draw(); },
  mute: () => { app.meta.muted = !app.meta.muted; setMuted(app.meta.muted); app.save(); draw(); },
  node: a => onRun(r => { R.enter(r, Number(a)); if (r.screen.s !== 'solemn') sound('drum'); }),
  take: a => onRun(r => { R.takeReward(r, a || null); sound('card'); }),
  skipleader: () => onRun(r => { if (r.screen.s === 'reward') r.screen = { ...r.screen, leaders: [] }; }),
  chosen: a => onRun(r => R.pickChosen(r, a || null)),
  drop: a => onRun(r => { R.removeCard(r, a === '' ? null : Number(a)); sound('card'); }),
  opt: a => onRun(r => { const c = r.corruption; R.chooseOption(r, a); sound(r.corruption > c ? 'shady' : 'coin'); }),
  tomap: () => onRun(R.toMap),
  buy: a => onRun(r => { const c = r.corruption; R.buy(r, Number(a)); sound(r.corruption > c ? 'shady' : 'coin'); }),
  heal: () => onRun(r => { R.shopHeal(r); sound('coin'); }), shopdrop: () => onRun(R.shopRemove),
  plenum: a => onRun(r => R.plenum(r, a as 'rest')),
  hush: () => { solemnLine++; draw(); },
  stop: a => onRun(r => { R.blockCheat(r, a as R.CheatId); sound('whistle'); }),
  bench: a => onRun(r => R.toggleBench(r, 'deck', Number(a))), unbench: a => onRun(r => R.toggleBench(r, 'bench', Number(a))),
  match: () => onRun(r => { R.startMatch(r); sound('drum'); }),
  finish: () => { app.run = null; app.save(); title = 'home'; draw(); },
};

/** Drag to scroll. Done by hand because browsers disagree about touch scrolling when the stage is turned on its side. */
let drag: { el: HTMLElement; from: number; top: number; moved: boolean; last: number; speed: number; when: number } | null = null, swallow = false, glide = 0;
const along = (ev: PointerEvent, el: HTMLElement) => (axis(el) === 'scrollLeft' ? (turned ? ev.clientY : ev.clientX) : turned ? -ev.clientX : ev.clientY) / zoom;
stage.addEventListener('pointerdown', ev => {
  cancelAnimationFrame(glide); swallow = false;
  const el = (ev.target as Element).closest<HTMLElement>('.scroller,.sheet,.deckview,.help,.wide');
  if (el && ev.isPrimary && ev.button === 0) drag = { el, from: along(ev, el), top: el[axis(el)], moved: false, last: along(ev, el), speed: 0, when: ev.timeStamp };
});
addEventListener('pointermove', ev => {
  if (!drag || !ev.isPrimary) return;
  const y = along(ev, drag.el);
  if (!drag.moved && Math.abs(y - drag.from) < 9) return;
  drag.moved = true;
  drag.el[axis(drag.el)] = drag.top - (y - drag.from);
  drag.speed = (drag.last - y) / Math.max(1, ev.timeStamp - drag.when); drag.last = y; drag.when = ev.timeStamp;
});
const drop = (ev: PointerEvent) => {
  if (!drag || !ev.isPrimary) return;
  const { el, moved, when } = drag; let v = ev.timeStamp - when < 60 ? Math.max(-22, Math.min(22, drag.speed * 16)) : 0;
  drag = null; swallow = moved;
  const step = () => { el[axis(el)] += v; v *= 0.94; if (Math.abs(v) > 0.6 && el.isConnected) glide = requestAnimationFrame(step); };
  if (moved && !matchMedia('(prefers-reduced-motion: reduce)').matches) step();
};
stage.addEventListener('wheel', ev => {
  const el = (ev.target as Element).closest<HTMLElement>('.across');
  if (el) { ev.preventDefault(); el.scrollLeft += (Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY) * (ev.deltaMode ? 30 : 1); }
}, { passive: false });
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);

stage.addEventListener('click', ev => {
  if (swallow) { swallow = false; return; } // that was the end of a drag, not a tap
  const el = (ev.target as Element).closest<HTMLElement>('[data-a]');
  if (!el || (el as HTMLButtonElement).disabled) return;
  const [name, arg = ''] = el.dataset.a!.split(':');
  if (name !== 'abandon') sureAt = 0;
  if (name.startsWith('b.')) battleAction(app, name.slice(2), arg); else ACTIONS[name]?.(arg);
});
addEventListener('keydown', ev => {
  if (overlay && ev.key === 'Escape') { overlay = null; draw(); return; }
  if (title || overlay || app.run?.screen.s !== 'battle') return;
  if (ev.key === ' ') ev.preventDefault();
  battleKey(app, ev.key);
});

/** The game is drawn on a 1280x720 stage and scaled to fit; upright phones get it turned sideways. */
let turned = false, zoom = 1;
function resize() {
  const w = innerWidth, h = innerHeight, turn = h > w && w < 620;
  const k = turn ? Math.min(h / 1280, w / 720) : Math.min(w / 1280, h / 720);
  turned = turn; zoom = k;
  fit.style.transform = `translate(-50%,-50%) ${turn ? 'rotate(90deg) ' : ''}scale(${k})`;
}
addEventListener('resize', resize);
resize();
draw();

if (import.meta.env.DEV) Object.assign(window, { app, R, show: () => { title = null; app.go(); } });
