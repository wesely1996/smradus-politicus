import { CARDS, FOREIGN_CORRUPT } from '../content/cards';
import type { Keyword } from '../engine/types';
import { cardFlavor, cardName, cardText, L, t, type UiKey } from '../i18n';
import { cardArt } from './art';

/** Card at natural size; the .big class makes the readable version. `cost` overrides the printed one. */
export function card(id: string, o: { big?: boolean; cls?: string; act?: string; cost?: number; extra?: string } = {}): string {
  const d = CARDS[id], kws = d.kws ?? [];
  const words = kws.map(k => L().keywords[k][0]).join(', ');
  const kind = d.leader ? 'leader' : d.type;
  const type = d.race === 'corrupt' ? t(FOREIGN_CORRUPT.includes(id) ? 'foreign' : 'corrupt') : t(`type_${kind}` as UiKey);
  const text = cardText(id), tag = o.act ? 'button' : 'div';
  const cost = o.cost ?? d.cost, long = text.length + words.length;
  return `<${tag} class="card ${kind} race-${d.race} ${o.big ? 'big' : ''} ${long > 60 || long + cardFlavor(id).length > 110 ? 'wordy' : ''} ${long > 105 ? 'nofla' : ''} ${o.cls ?? ''}" ${o.act ? `data-a="${o.act}"` : ''}>
    <span class="cost ${cost < d.cost ? 'cheap' : ''}">${cost}</span>
    <span class="art">${cardArt(id)}</span>
    <span class="cname">${cardName(id)}</span>
    <span class="body">${words && d.type === 'unit' ? `<b>${words}</b>` : ''}${text ? `<span>${text}</span>` : ''}${o.big ? `<i>${cardFlavor(id)}</i>` : ''}</span>
    <span class="ctype">${type}</span>
    ${d.type === 'unit' ? `<span class="atk">${d.atk}</span><span class="hp">${d.hp}</span>` : ''}${o.extra ?? ''}
  </${tag}>`;
}
export function keywordTips(kws: Keyword[]): string {
  return [...new Set(kws)].map(k => `<p><b>${L().keywords[k][0]}</b> ${L().keywords[k][1]}</p>`).join('');
}
export const btn = (label: string, act: string, cls = '', disabled = false) =>
  `<button class="btn ${cls}" data-a="${act}" ${disabled ? 'disabled' : ''}>${label}</button>`;
export const bar = (label: string, n: number, max: number, cls: string, text = `${n}/${max}`) =>
  `<div class="bar ${cls}"><span class="lbl">${label}</span><span class="val">${text}</span><div class="track"><div class="fill" style="width:${Math.max(0, Math.min(100, (n / max) * 100))}%"></div></div></div>`;
