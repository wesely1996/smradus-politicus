import { CARDS } from '../content/cards';
import SHEETS from '../art/sheets.json';
import type { Look } from '../content/enemies';

/** Drop a picture into src/art/cards/<card id>.jpg (or png/webp) and it replaces the drawn placeholder. */
const files = (m: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(m).map(([k, v]) => [k.split('/').pop()!.replace(/\.\w+$/, ''), v as string]));
const CARD_IMG = files(import.meta.glob('../art/cards/*.{jpg,png,webp}', { eager: true, query: '?url', import: 'default' }));
const FACE_IMG = files(import.meta.glob('../art/faces/*.{jpg,png,webp}', { eager: true, query: '?url', import: 'default' }));
export const SCENE = files(import.meta.glob('../art/scenes/*.{jpg,png,webp}', { eager: true, query: '?url', import: 'default' }));

const INK = '#1b1a17';
const S = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
const P = (d: string, f = 'none', extra = '') => `<path d="${d}" fill="${f}" ${S} ${extra}/>`;
const C = (x: number, y: number, r: number, f = 'none') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${S}/>`;
const R = (x: number, y: number, w: number, h: number, f = 'none', rx = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${S}/>`;
const T = (x: number, y: number, s: string, size = 20, f = INK) => `<text x="${x}" y="${y}" font-size="${size}" font-family="Barlow Condensed, Arial Narrow, sans-serif" font-weight="800" text-anchor="middle" fill="${f}">${s}</text>`;

const RED = '#b3262a', GOLD = '#e0a83a', BLUE = '#2f618f', PAPER = '#efe6cf', OLIVE = '#6a7046', GREY = '#8b8878', SKIN = '#e3b48f', DARK = '#2b2c33', WHITE = '#f8f4e8', YEL = '#e6d34a', BROWN = '#7a5234';

interface Who { hair?: string; coat?: string; skin?: string; hat?: string; style?: 'short' | 'long' | 'bald' | 'scarf' | 'beret' | 'helmet' | 'brim' | 'bun'; beard?: string; glasses?: boolean; vest?: boolean; suit?: boolean; mask?: boolean }
/** Bust of a person in a 100x100 box. */
function person(w: Who = {}): string {
  const { hair = '#5a3a22', coat = OLIVE, skin = SKIN, hat = RED, style = 'short' } = w;
  let s = '';
  if (style === 'long') s += P('M27 40Q24 10 50 10T73 40L80 84H20Z', hair);
  s += P('M12 102Q14 68 38 64H62Q86 68 88 102Z', w.vest ? YEL : coat);
  if (w.vest) s += P('M30 66L34 102M70 66L66 102', 'none').replace(/#1b1a17/g, '#c9c9c2') + P('M20 86H80', 'none').replace(/#1b1a17/g, '#c9c9c2');
  if (w.suit) s += P('M40 64L50 84L60 64Z', WHITE) + P('M47 70H53L55 90L50 97L45 90Z', RED);
  s += P('M42 56V66Q50 73 58 66V56', skin) + P('M31 34Q31 60 50 62Q69 60 69 34Q69 16 50 16T31 34Z', skin);
  s += P('M37 34L46 36M63 34L54 36', 'none') + `<circle cx="43" cy="41" r="2.6" fill="${INK}"/><circle cx="57" cy="41" r="2.6" fill="${INK}"/>` + P('M50 42L47 49H51', 'none', 'stroke-width="2.5"');
  if (w.beard) s += P('M31 42Q33 68 50 70T69 42Q62 52 50 50T31 42Z', w.beard);
  if (w.mask) s += P('M31 43Q50 38 69 43Q68 61 50 63T31 43Z', DARK); else s += P('M44 55Q50 57 57 53', 'none');
  if (w.glasses) s += C(42, 41, 7, 'rgba(255,255,255,.45)') + C(58, 41, 7, 'rgba(255,255,255,.45)') + P('M49 41H51');
  if (style === 'short') s += P('M29 36Q25 8 52 9Q76 9 71 36Q66 24 58 25Q44 29 38 22Q33 27 29 36Z', hair);
  if (style === 'long') s += P('M30 38Q32 14 52 14Q70 15 71 38Q60 32 54 22Q46 34 30 38Z', hair);
  if (style === 'bun') s += C(50, 8, 8, hair) + P('M30 34Q32 13 50 13T70 34Q58 22 50 22T30 34Z', hair);
  if (style === 'scarf') s += P('M26 60Q18 10 50 8T74 60L62 68Q72 30 50 24T38 68Z', hat) + P('M44 68L36 84M56 68L62 84', hat);
  if (style === 'beret') s += P('M26 28Q24 10 54 9Q82 10 74 28Q50 20 26 28Z', hat);
  if (style === 'helmet') s += P('M27 36Q26 6 50 6T73 36Z', hat) + P('M23 36H77');
  if (style === 'brim') s += P('M34 24Q36 6 50 8T66 24Z', hat) + P('M16 26Q50 14 84 26Q50 34 16 26Z', hat);
  return s;
}

/** Head and shoulders of a monster in a 100x100 box, always in a suit: that is how you can tell. */
function beast(k: 'vampir' | 'vukodlak' | 'drekavac' | 'psoglav', o: { coat?: string; hat?: string; tint?: string } = {}): string {
  const coat = o.coat ?? DARK;
  const suit = P('M6 102Q8 74 34 68H66Q92 74 94 102Z', coat) + P('M36 68L50 88L64 68Z', WHITE) + P('M46 73H54L56 92L50 99L44 92Z', RED);
  const eye = (x: number, y: number, c: string, r = 4.5) => `<ellipse cx="${x}" cy="${y}" rx="${r + 1.5}" ry="${r}" fill="${c}" stroke="${INK}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="1.8" fill="${INK}"/>`;
  if (k === 'vampir') {
    const f = o.tint ?? '#c3ccb8';
    return P('M10 84Q14 40 30 50L42 72M90 84Q86 40 70 50L58 72', '#7a1f28') + suit + P('M27 36L12 22L26 52ZM73 36L88 22L74 52Z', f)
      + P('M26 34Q26 72 50 76Q74 72 74 34Q72 12 50 12T26 34Z', f) + P('M24 40Q20 6 50 5T76 40Q70 22 58 22L50 34L42 22Q30 22 24 40Z', INK)
      + P('M33 38L46 43M67 38L54 43') + eye(40, 46, '#e8c33c') + eye(60, 46, '#e8c33c') + P('M46 55Q50 52 54 55') + P('M36 62Q50 70 64 62Q50 66 36 62Z', '#5b1118') + P('M41 64L43 72L46 65ZM54 65L57 72L59 64Z', WHITE, 'stroke-width="2.5"');
  }
  if (k === 'vukodlak') {
    const f = o.tint ?? '#7d6148';
    return suit + P('M22 36L18 4L40 18ZM78 36L82 4L60 18Z', f) + P('M20 34L14 46L22 48L16 60L28 60L28 72L40 70L50 80L60 70L72 72L72 60L84 60L78 48L86 46L80 34Q70 12 50 14T20 34Z', f)
      + P('M36 50Q50 42 64 50L60 70Q50 78 40 70Z', '#c9ad8b') + P('M43 50H57L50 58Z', INK) + P('M28 36L44 42M72 36L56 42') + eye(38, 44, '#f0c53a') + eye(62, 44, '#f0c53a') + P('M41 66Q50 60 59 66L57 73Q50 77 43 73Z', '#5b1118') + P('M43 66L45 72L48 65M52 65L55 72L57 66', WHITE, 'stroke-width="2"');
  }
  if (k === 'drekavac') {
    const f = o.tint ?? '#b9b6a6';
    return suit + P('M24 34Q18 88 50 90T76 34Q74 4 50 4T24 34Z', f) + P('M30 14L20 2M42 8L38 -4M58 8L62 -4M70 14L80 2') + eye(36, 24, '#f2f0df', 6) + eye(64, 24, '#f2f0df', 6) + eye(44, 36, '#f2f0df', 3.5) + eye(57, 36, '#f2f0df', 3.5)
      + P('M32 60Q32 44 50 44T68 60Q68 84 50 84T32 60Z', '#5b1118') + P('M35 52L39 58L43 48L47 55L51 46L55 55L58 48L62 57L65 52', WHITE, 'stroke-width="2.5"') + P('M40 76Q50 68 60 76Q50 84 40 76Z', '#c4474d');
  }
  const f = o.tint ?? '#a9865c';
  return suit + P('M28 26Q8 16 10 48Q14 64 28 52ZM72 26Q92 16 90 48Q86 64 72 52Z', '#6f5237') + P('M26 34Q24 74 50 78Q76 74 74 34Q70 12 50 12T26 34Z', f) + (o.hat ? P('M26 26Q28 4 50 5T74 26Z', o.hat) : '')
    + eye(50, 32, '#f0c53a', 8) + P('M36 22Q50 14 64 22') + P('M34 54Q50 42 66 54Q68 74 50 76T34 54Z', '#d9c09b') + P('M42 51H58L50 60Z', INK) + P('M38 66Q50 72 62 66') + P('M42 67L44 72L47 68M53 68L56 72L58 67', '#9aa0a6', 'stroke-width="2.5"');
}

const bubble = (inner: string, f = WHITE) => P('M10 20H90V70H46L30 90V70H10Z', f) + inner;
const box = (f: string) => R(16, 40, 68, 48, f) + R(34, 36, 32, 8, INK);
const M: Record<string, string> = {
  phone: R(30, 6, 40, 88, DARK, 8) + R(35, 16, 30, 62, '#9fd0e0') + C(50, 86, 3, WHITE),
  dog: P('M22 58Q22 40 40 42L60 42Q70 22 84 28L94 36L84 44Q80 60 74 62V88H64V70H40V88H30V68Q18 64 12 44Z', BROWN) + P('M74 28L70 14L82 24', '#5a3a22') + P('M40 42H60L62 62H40Z', YEL),
  bread: P('M20 70Q6 40 34 34Q44 14 62 26Q90 26 84 56Q86 76 60 76H30Z', '#d99a4a') + P('M36 40L46 56M52 32L62 50M68 34L74 48'),
  mic: C(50, 26, 18, GREY) + P('M36 20H64M34 30H66M50 8V44') + P('M42 44H58L54 92H46Z', DARK),
  car: P('M8 66L16 44L34 42L44 26H70L82 44L94 50V66Z', YEL) + C(28, 68, 10, DARK) + C(74, 68, 10, DARK) + P('M44 30L38 42H58V30ZM62 30V42H76L68 30Z', '#9fd0e0') + R(48, 16, 20, 10, WHITE),
  hands: [18, 38, 58, 78].map((x, i) => P(`M${x - 7} 100V${50 - (i % 2) * 14}Q${x} ${36 - (i % 2) * 14} ${x + 7} ${50 - (i % 2) * 14}V100Z`, [SKIN, '#b97f57', '#f0cbb0', '#8d5a3a'][i])).join('') + P('M4 78H96'),
  drum: P('M18 40V74Q50 92 82 74V40Z', RED) + `<ellipse cx="50" cy="40" rx="32" ry="12" fill="${PAPER}" ${S}/>` + P('M18 48L34 82L50 52L66 82L82 48') + P('M30 8L46 38M76 6L58 36', 'none', 'stroke-width="6"'),
  bike: C(24, 66, 19) + C(76, 66, 19) + P('M24 66L42 34H66L76 66M42 34L52 66L66 34M52 66H24M36 28H48M66 34L62 22H74', 'none').replace('stroke-width="4"', 'stroke-width="6"').replace(INK, RED),
  road: P('M38 10H62L96 98H4Z', GREY) + P('M50 18V28M50 40V54M50 68V90', 'none', 'stroke-dasharray="none"').replace(INK, WHITE) + P('M12 60Q22 44 34 58L36 70H10ZM66 78Q76 60 90 76L92 88H64Z', BROWN),
  book: P('M8 24Q30 12 50 26Q70 12 92 24V82Q70 70 50 84Q30 70 8 82Z', PAPER) + P('M50 26V84M18 36Q30 30 42 38M18 48Q30 42 42 50M58 38Q70 30 82 36M58 50Q70 42 82 48'),
  tome: P('M20 14H78V84H26Q16 84 16 74V20Q16 14 20 14Z', BLUE) + P('M16 76Q18 68 26 68H78', PAPER) + R(32, 26, 32, 18, GOLD),
  scales: P('M50 10V86M30 88H70M16 28H84') + P('M4 56L16 28L28 56Q16 68 4 56ZM72 56L84 28L96 56Q84 68 72 56Z', GOLD) + C(50, 12, 5, GOLD),
  folder: P('M10 24H40L48 34H90V84H10Z', '#c9a45a') + T(50, 68, 'SECRET', 19, RED),
  laptop: R(20, 18, 60, 44, DARK) + R(26, 24, 48, 32, '#24402c') + T(50, 46, '&lt;/&gt;', 20, '#8fd37c') + P('M8 78L20 62H80L92 78Z', GREY),
  notes: P('M34 78V22L80 14V68', 'none', 'stroke-width="6"') + `<ellipse cx="26" cy="80" rx="11" ry="8" fill="${INK}"/><ellipse cx="72" cy="70" rx="11" ry="8" fill="${INK}"/>`,
  tractor: P('M30 54V20H64V46L88 50V68H30Z', RED) + P('M38 28H56V46H38Z', '#9fd0e0') + P('M78 48V28') + C(30, 68, 22, DARK) + C(30, 68, 9, GOLD) + C(80, 76, 13, DARK) + C(80, 76, 5, GOLD),
  plane: P('M6 54L40 48L62 12H72L64 46L86 44L94 34H100L94 54L78 58L60 58L62 90H52L38 60L8 62Z', WHITE),
  mask: P('M14 26Q50 6 86 26Q88 74 50 94Q12 74 14 26Z', '#8aa565') + P('M26 42Q36 34 44 46Q34 52 26 42ZM74 42Q64 34 56 46Q66 52 74 42Z', WHITE) + P('M32 66Q50 78 68 66L62 78H38Z', '#5b1118') + P('M8 30L-4 40M92 30L104 40'),
  bubbles: P('M8 12H62V44H34L22 56V44H8Z', '#a7d08a') + P('M38 52H92V84H78V96L66 84H38Z', WHITE) + P('M18 24H52M18 33H42M48 64H82M48 73H70'),
  lens: C(42, 40, 28, 'rgba(180,220,235,.7)') + P('M62 60L90 90', 'none', 'stroke-width="11"') + P('M28 40L38 50L56 30', 'none', 'stroke-width="7"').replace(INK, RED),
  coins: [80, 66, 52].map(y => `<ellipse cx="36" cy="${y}" rx="24" ry="9" fill="${GOLD}" ${S}/>`).join('') + [80, 68].map(y => `<ellipse cx="72" cy="${y}" rx="20" ry="8" fill="${GOLD}" ${S}/>`).join('') + P('M50 6V32M40 22L50 34L60 22'),
  pot: P('M16 40H84V72Q84 88 68 88H32Q16 88 16 72Z', GREY) + P('M4 46H16M84 46H96M12 38H88') + P('M30 28Q24 18 32 8M50 28Q44 18 52 8M70 28Q64 18 72 8'),
  gavel: P('M18 30L44 10L64 36L38 56Z', BROWN) + P('M54 44L92 78', 'none', 'stroke-width="9"') + R(10, 78, 48, 12, BROWN),
  fist: P('M26 50V28Q26 20 34 20T42 28Q42 16 50 16T58 26Q60 18 67 20T74 30V56Q74 72 62 76V98H36V76Q24 68 26 50Z', SKIN) + P('M42 28V44M58 28V44M26 50H54Q62 50 60 58H44'),
  house: P('M10 50L50 14L90 50V90H10Z', '#c98d5c') + R(40, 58, 20, 32, BROWN) + R(20, 56, 12, 12, YEL) + P('M70 8A12 12 0 1 0 86 22A14 14 0 0 1 70 8Z', YEL),
  sit: [22, 50, 78].map((x, i) => C(x, 40, 10, [SKIN, '#b97f57', '#f0cbb0'][i]) + P(`M${x - 13} 84Q${x - 14} 54 ${x} 52T${x + 13} 84Z`, [OLIVE, RED, BLUE][i])).join('') + P('M4 86H96'),
  chain: [18, 50, 82].map((x, i) => C(x, 26, 10, [SKIN, '#b97f57', '#f0cbb0'][i]) + P(`M${x - 9} 94V44Q${x} 34 ${x + 9} 44V94Z`, [YEL, RED, BLUE][i])).join('') + P('M27 52L41 52M59 52L73 52', 'none', 'stroke-width="7"'),
  cross: R(12, 14, 76, 72, WHITE, 8) + P('M42 24H58V42H76V58H58V76H42V58H24V42H42Z', RED),
  letter: R(8, 26, 84, 54, PAPER) + P('M8 28L50 58L92 28') + P('M88 10Q60 0 40 14M40 14L52 18M40 14L46 4').replace(INK, RED),
  nope: bubble(P('M34 30L66 60M66 30L34 60', 'none', 'stroke-width="9"').replace(INK, RED)),
  talk: bubble(P('M22 34H78M22 45H70M22 56H76')),
  zip: bubble(P('M20 45H80M28 38V52M38 38V52M48 38V52M58 38V52M68 38V52', 'none', 'stroke-width="5"'), '#cfcabb'),
  vest: P('M30 10L42 20H58L70 10L86 26L78 42V92H22V42L14 26Z', YEL) + P('M50 20V92M22 60H78M22 74H78').replace(/#1b1a17/, '#8b8878'),
  umbrella: P('M6 52Q10 10 50 10T94 52Q80 42 66 52Q58 42 50 52Q42 42 34 52Q20 42 6 52Z', RED) + P('M50 10V84Q50 94 40 92', 'none', 'stroke-width="5"'),
  whistle: P('M8 34H60V20H74V36Q92 44 88 64Q82 86 58 82Q40 78 40 56H8Z', '#b9bfc4') + C(62, 58, 11, DARK) + P('M84 16L94 8M90 26L100 24'),
  thermos: R(32, 30, 36, 62, '#5f7f8c', 6) + R(36, 8, 28, 22, RED) + P('M32 48H68M68 40Q84 42 82 58T68 72'),
  badge: P('M40 4L46 26M60 4L54 26') + R(20, 26, 60, 66, WHITE, 5) + R(20, 26, 60, 18, RED) + T(50, 40, 'PRESS', 15, WHITE) + C(50, 60, 8, SKIN) + P('M36 84Q38 70 50 70T64 84'),
  robots: [28, 72].map(x => R(x - 18, 26, 36, 30, GREY, 5) + C(x - 7, 40, 4, YEL) + C(x + 7, 40, 4, YEL) + P(`M${x} 26V14M${x - 8} 50H${x + 8}`) + R(x - 14, 60, 28, 26, '#6d6b60')).join(''),
  receiver: P('M8 40Q50 0 92 40L84 56L66 50V38Q50 32 34 38V50L16 56Z', RED) + P('M22 90L32 56H68L78 90Z', DARK) + C(50, 72, 9, PAPER),
  valve: P('M4 60H96V82H4Z', '#6b8794') + P('M42 60V40H58V60') + C(50, 28, 18, RED) + C(50, 28, 6, PAPER) + P('M50 10V22M50 34V46M32 28H44M56 28H68') + P('M84 60V82M16 60V82'),
  battery: R(14, 30, 64, 44, '#6f9b52', 6) + R(78, 42, 10, 20, GREY) + P('M50 34L34 54H46L42 70L60 48H48Z', YEL),
  crane: P('M24 94V12L92 26M24 12L8 26M24 26L80 24M16 94H34', 'none', 'stroke-width="6"').replace(INK, '#c58a1e') + P('M78 26V54') + R(66, 54, 24, 18, RED),
  stamp: P('M40 12H60L56 44H76V60H24V44H44Z', BROWN) + P('M18 78H82', 'none', 'stroke-width="8"').replace(INK, RED) + T(50, 96, 'APPROVED', 15, RED),
  arrow: P('M12 80Q14 30 58 32V14L92 44L58 72V54Q34 52 12 80Z', GOLD),
  ghost: P('M20 94V44Q20 10 50 10T80 44V94L70 84L60 94L50 84L40 94L30 84Z', '#dfe5dd') + `<ellipse cx="40" cy="42" rx="5" ry="8" fill="${INK}"/><ellipse cx="60" cy="42" rx="5" ry="8" fill="${INK}"/>` + R(60, 58, 30, 20, PAPER) + P('M66 68L72 74L84 62', 'none').replace(INK, RED),
  ballot: box('#c9b88a') + [[28, 6, -14], [50, 0, 6], [66, 10, 18]].map(([x, y, r]) => `<g transform="rotate(${r} ${x} ${y})">${R(x - 8, y, 20, 32, WHITE)}</g>`).join('') + R(16, 44, 68, 46, '#c9b88a') + P('M34 66L44 76L66 56', 'none', 'stroke-width="6"').replace(INK, RED),
  drop: P('M50 6Q84 50 78 68Q72 94 50 94T22 68Q16 50 50 6Z', RED) + P('M34 66Q36 80 48 82').replace(INK, WHITE),
  moon: C(50, 48, 38, '#efe3b0') + C(38, 36, 7, '#d8c88c') + C(62, 58, 10, '#d8c88c') + P('M0 100L22 70L34 86L50 62L70 88L84 74L100 100Z', DARK),
  door: R(24, 8, 52, 86, BROWN) + C(66, 52, 3, GOLD) + P('M2 52H40M28 40L42 52L28 64', 'none', 'stroke-width="7"').replace(INK, RED),
  tv: P('M36 4L50 20L68 2') + R(8, 20, 84, 62, '#6a4a33', 8) + R(16, 28, 56, 46, '#a9d0d6', 6) + C(82, 40, 4, GOLD) + C(82, 56, 4, GOLD) + P('M26 62L38 42L48 56L56 46L64 62Z', RED),
  camera: R(8, 30, 84, 54, DARK, 6) + R(34, 18, 30, 14, DARK) + C(50, 56, 20, GREY) + C(50, 56, 10, '#9fd0e0') + P('M76 14L84 4M88 20L98 14', 'none', 'stroke-width="5"').replace(INK, YEL),
  chairs: [16, 34, 52, 70, 88].map((x, i) => P(`M${x - 7} 90V58H${x + 7}V90M${x - 7} 70H${x + 7}`, RED) + C(x, 44 - (i % 2) * 4, 8, '#b9b6a6')).join('') + P('M0 24H100', 'none', 'stroke-width="6"'),
  tent: P('M50 14L96 88H4Z', WHITE) + P('M50 14L38 88H62Z', DARK) + P('M50 14V2L68 8L50 12', RED),
  shovel: P('M50 6V56M38 6H62', 'none', 'stroke-width="7"') + P('M32 54H68V74Q68 92 50 96Q32 92 32 74Z', GREY),
  contract: P('M18 6H70L84 20V94H18Z', PAPER) + P('M28 28H72M28 40H72M28 52H60') + C(66, 76, 12, RED) + P('M28 78Q36 66 42 78T54 74'),
  mixer: P('M30 18L78 34L62 78L22 58Z', '#d0913a') + P('M36 34L66 44M30 48L62 60') + C(28, 84, 9, DARK) + P('M44 70L58 92H76L62 74') + P('M78 34L90 44L80 52', GREY),
  briefcase: P('M36 30V18H64V30') + R(8, 30, 84, 56, BROWN, 6) + P('M8 54H92') + R(44, 48, 12, 14, GOLD),
  ribbon: P('M0 52H100', 'none', 'stroke-width="14"').replace(INK, RED) + P('M40 80L62 28M60 80L38 28', 'none', 'stroke-width="6"') + C(36, 86, 8, 'none') + C(64, 86, 8, 'none'),
  scale: P('M50 8Q88 30 78 70Q68 94 50 96Q32 94 22 70Q12 30 50 8Z', '#7c9a56') + P('M50 20V84M36 44Q50 56 64 44M32 62Q50 76 68 62'),
  slime: P('M10 86Q4 50 30 46Q34 14 56 20Q82 24 78 48Q98 56 90 86Z', '#a6bf4b') + C(44, 46, 6, WHITE) + C(62, 46, 6, WHITE) + P('M36 66Q52 78 70 64'),
  gas: P('M22 72Q2 66 14 48Q8 28 32 30Q42 8 62 22Q90 18 86 44Q102 62 78 72Z', '#b9c7a0') + C(42, 46, 5, INK) + C(62, 46, 5, INK) + P('M40 60Q52 54 66 60') + P('M26 84H60M42 94H78'),
  claw: P('M20 96Q10 56 30 44L22 12L42 36L48 4L56 36L78 10L70 46Q90 60 74 96Z', '#7c9a56') + P('M34 60Q50 50 66 60'),
  tail: P('M6 84Q50 96 70 66Q86 40 60 34Q44 30 46 14L58 4L66 20Q96 26 92 60Q86 102 6 98Z', '#7c9a56') + P('M66 20L78 16M84 34L96 32M92 60L102 64'),
  siren: P('M24 70V46Q24 18 50 18T76 46V70Z', RED) + R(14, 70, 72, 16, DARK) + P('M50 10V0M18 22L10 14M82 22L90 14M8 48H-4M92 48H104').replace(INK, YEL),
  page: P('M12 12H78V88H20Q12 88 12 80ZM78 26H90V80Q90 88 82 88', PAPER) + T(45, 34, 'SABAR', 21, RED) + R(20, 42, 24, 24, GREY) + P('M52 46H70M52 55H70M52 64H70M20 75H70'),
};

const p = person, b = beast;
const DRAW: Record<string, [string, string?]> = {
  citizen: [p({ coat: BLUE }), '#a8a48f'], memeadmin: [M.phone], mascot: [M.dog, '#a9b48a'], steward: [p({ vest: true, hair: INK }), '#8fa0a8'], baker: [M.bread, '#5e6478'], reporter: [M.mic, '#8fa0a8'], taxi: [M.car, '#5e6478'],
  delegate: [M.hands, '#c9a45a'], drummer: [M.drum, '#c9a45a'], cyclist: [M.bike, '#9db7a5'], walker: [M.road, '#9db7a5'], lawstudent: [p({ style: 'bun', hair: INK, glasses: true, coat: '#7a2b34' }), '#b7ab8d'], insider: [M.folder, '#4f4a57'], coder: [M.laptop, '#4f5a57'],
  engineer: [p({ style: 'helmet', hat: YEL, beard: '#d9d6cc', coat: BLUE }), '#a8a48f'], veteran: [p({ style: 'beret', hat: '#7a1f28', beard: GREY, coat: '#58603c' }), '#8b8878'], teacher: [p({ style: 'long', hair: '#7a3b22', glasses: true, coat: RED }), '#6d8570'], choir: [M.notes, '#c9a45a'], tractors: [M.tractor, '#9db7a5'], cousin: [M.plane, '#8fb3c8'],
  professor: [p({ hair: '#d9d6cc', beard: '#d9d6cc', glasses: true, coat: '#6b4a33' }), '#b7ab8d'], farmer: [p({ style: 'brim', hat: '#c9a45a', beard: '#6b4a33', coat: '#4c6b86' }), '#a9b48a'], grandma: [p({ style: 'scarf', hat: RED, coat: '#4f4a57', skin: '#e6bd9c' }), '#c9a45a'], biker: [p({ style: 'helmet', hat: DARK, beard: '#a8682e', coat: INK }), '#b0603a'], vila: [p({ style: 'long', hair: '#f0ead2', coat: WHITE, skin: '#f0d5c0' }), '#7fa89a'],
  unmask: [M.mask, '#a34a3c'], groupchat: [M.bubbles, '#6b8794'], factcheck: [M.lens, '#c9b88a'], crowdfunding: [M.coins, '#6d8570'], livestream: [M.phone, '#a34a3c'], pots: [M.pot, '#c98d3c'], openmic: [M.mic, '#c98d3c'], ruling: [M.gavel, '#b7ab8d'], generalstrike: [M.fist, '#a34a3c'],
  lielow: [M.house, '#3f4a63'], sitin: [M.sit, '#9db7a5'], humanchain: [M.chain, '#8fb3c8'], firstaid: [M.cross, '#8fb3c8'], legalaid: [M.scales, '#b7ab8d'], inat: [M.fist, '#c98d3c'], stewardline: [M.chain, '#8fa0a8'], returntosender: [M.letter, '#a9b48a'], nottrue: [M.nope, '#6b8794'],
  vest: [M.vest, '#8fa0a8'], umbrella: [M.umbrella, '#6b8794'], whistle: [M.whistle, '#c98d3c'], thermos: [M.thermos, '#b7ab8d'], book: [M.tome, '#c9b88a'], bicycle: [M.bike, '#b7ab8d'], presspass: [M.badge, '#8fa0a8'], tractor: [M.tractor, '#c9a45a'],
  bouncer: [p({ style: 'bald', suit: true, coat: DARK }), '#7d6b3a'], botfarm: [M.robots, '#7d6b3a'], phonecall: [M.receiver, '#7d6b3a'], gasdeal: [M.valve, '#8fa9b8'], memorandum: [M.battery, '#7d6b3a'], turnkey: [M.crane, '#b0805a'], partnership: [M.stamp, '#6b7fa3'],
  scandal: [M.page, '#7a1f28'], promise: [M.talk, '#8a7a5a'], dodge: [M.arrow, '#6b5d58'], nocomment: [M.zip, '#4f4a57'],
  phantom: [M.ghost, '#4c5563'], voter: [b('vampir'), '#54404f'], pensioner: [b('vampir', { coat: '#6d6b60', tint: '#d3d2c0' }), '#5e6478'], clerk: [b('vampir', { coat: '#4d6a72' }), '#6b5d58'], director: [b('vampir', { coat: INK, tint: '#aeb9a5' }), '#7a3a34'], count: [b('vampir', { coat: '#3a1720', tint: '#e2e4d6' }), '#7a1f28'], stuffing: [M.ballot, '#54404f'], blooddrive: [M.drop, '#d8cfbd'],
  pup: [b('vukodlak', { tint: '#b08a62', coat: BLUE }), '#8a8f9c'], switcher: [b('vukodlak', { tint: '#94795c' }), '#5e6478'], moderate: [b('vukodlak', { tint: '#8a8578', coat: '#5b5f55' }), '#6b7a86'], furcoat: [b('vukodlak', { coat: '#8f6a44' }), '#4c4a58'], whip: [b('vukodlak', { tint: '#4b4038', coat: INK }), '#7a3a34'], howl: [M.moon, '#2e3a55'], crossfloor: [M.door, '#6b5d58'],
  paparazzo: [M.camera, '#7a3a34'], screamer: [b('drekavac'), '#8a3a34'], host: [b('drekavac', { coat: '#2f618f', tint: '#cfc3a8' }), '#c98d3c'], pundits: [M.chairs, '#4f5a6d'], anchor: [b('drekavac', { coat: INK, tint: '#a5b0ad' }), '#2f4a6d'], breaking: [M.siren, '#4c2a30'], broadcast: [M.tv, '#54404f'],
  bused: [b('psoglav', { coat: OLIVE, hat: RED }), '#a8a48f'], eater: [b('psoglav', { coat: '#6b4a33', tint: '#c4a274' }), '#a9b48a'], masked: [b('psoglav', { coat: INK, hat: INK }), '#6d6b60'], shove: [M.fist, '#5b3a34'],
  piglet: [M.shovel, '#b98a7a'], tender: [M.contract, '#b98a7a'], concrete: [M.mixer, '#a89a86'], consultant: [M.briefcase, '#7fa89a'], urgent: [M.stamp, '#b98a7a'], annex: [M.contract, '#8a7a5a'],
  honorary: [M.badge, '#7c8a56'], adviser: [M.receiver, '#7c8a56'], nightschool: [M.house, '#4a5438'], ribbon: [M.ribbon, '#8fb3c8'],
  scales: [M.scale, '#4f5a45'], slimy: [M.slime, '#4f5a45'], gaseous: [M.gas, '#5b6358'], clawed: [M.claw, '#7a3a34'], tailswipe: [M.tail, '#7a3a34'], session: [M.tv, '#4f5a45'],
};
const RAYS = Array.from({ length: 12 }, (_, i) => `<path d="M165 120L${165 + 260 * Math.cos((i * Math.PI) / 6)} ${120 + 260 * Math.sin((i * Math.PI) / 6)}L${165 + 260 * Math.cos((i * Math.PI) / 6 + 0.24)} ${120 + 260 * Math.sin((i * Math.PI) / 6 + 0.24)}Z" fill="#fff" opacity=".13"/>`).join('');

const ALIAS: Record<string, string> = SHEETS.alias;
export function cardArt(id: string): string {
  const pic = CARD_IMG[id] ?? CARD_IMG[ALIAS[id]];
  if (pic) return `<img src="${pic}" alt="" draggable="false">`;
  const [body, bg = '#a8a48f'] = DRAW[id] ?? [M.page, '#888'];
  return `<svg viewBox="0 0 330 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="330" height="240" fill="${bg}"/>${RAYS}<g transform="translate(53 14) scale(2.24)">${body}</g></svg>`;
}
export function face(look: Look | 'student' | 'student2'): string {
  if (FACE_IMG[look]) return `<img src="${FACE_IMG[look]}" alt="" draggable="false">`;
  const bg = { vampir: '#54404f', vukodlak: '#3c4a63', drekavac: '#7a3a34', psoglav: '#6d6b4a' }[look as 'vampir'] ?? '#666';
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${bg}"/>${beast(look as 'vampir')}</svg>`;
}

const icon = (d: string) => `<svg viewBox="0 0 100 100" aria-hidden="true">${d}</svg>`;
export const ICON: Record<string, string> = {
  battle: icon(P('M14 14L70 74M86 14L30 74M20 84L34 70M80 84L66 70', 'none', 'stroke-width="9"')),
  elite: icon(P('M50 10Q90 10 86 48Q84 62 72 66V84H28V66Q16 62 14 48Q10 10 50 10Z', WHITE) + C(36, 44, 8, INK) + C(64, 44, 8, INK) + P('M42 84V72M58 84V72')),
  event: icon(T(50, 78, '?', 90)), temptation: icon(M.briefcase), shop: icon(R(18, 40, 64, 34, GREY) + R(28, 12, 44, 28, WHITE) + R(28, 62, 44, 30, WHITE) + P('M36 74H64M36 83H58')),
  plenum: icon(M.hands), solemn: icon(P('M38 44H62V94H38Z', WHITE) + P('M50 44V34') + P('M50 6Q64 22 50 34Q36 22 50 6Z', GOLD)), boss: icon(P('M10 80L16 26L36 50L50 14L64 50L84 26L90 80Z', GOLD)),
  megaphone: icon(P('M10 38L32 38L80 12V84L32 60H10Z', RED) + P('M22 60L28 90H42L36 62', WHITE) + P('M90 34Q98 48 90 62')),
};
export const sketch = (id: keyof typeof M) => icon(M[id]);
export const isMonster = (id: string) => !['human', 'corrupt'].includes(CARDS[id].race);
