import { expect, test } from 'vitest';
import { ALL } from '../src/content/cards';
import { ENEMIES, RACES } from '../src/content/enemies';
import { EVENTS } from '../src/content/events';
import { ACTS } from '../src/content/maps';
import { LOCALES } from '../src/i18n';
import { en } from '../src/i18n/en';

for (const [code, l] of Object.entries(LOCALES)) {
  test(`${code} translates everything`, () => {
    const missing: string[] = [];
    const need = (ok: unknown, what: string) => { if (!ok) missing.push(what); };
    for (const k of Object.keys(en.ui)) need(l.ui[k as keyof typeof en.ui], `ui.${k}`);
    for (const c of ALL) {
      need(l.cards[c.id], `cards.${c.id}`);
      if (c.on || c.level) need(l.cards[c.id]?.[1], `cards.${c.id} rules text`);
      for (const k of c.kws ?? []) need(l.keywords[k], `keywords.${k}`);
    }
    for (const e of ENEMIES) { need(l.enemies[e.id], `enemies.${e.id}`); need(l.passives[e.passive], `passives.${e.passive}`); }
    for (const r of RACES) need(l.journal[r]?.length === 6, `journal.${r}`);
    for (const e of EVENTS) { need(l.events[e.id], `events.${e.id}`); for (const o of e.options) need(l.events[e.id]?.options[o.id], `events.${e.id}.${o.id}`); }
    for (const row of ACTS.flat()) for (const p of 'places' in row ? row.places : [row.at]) need(l.places[p.id], `places.${p.id}`);
    for (const row of ACTS.flat()) if ('solemn' in row) need(l.solemn[row.solemn], `solemn.${row.solemn}`);
    for (const k of ['clean', 'stained', 'scaled', 'colleague', 'lost', 'lostscaled']) need(l.endings[k], `endings.${k}`);
    expect(missing).toEqual([]);
  });
}
