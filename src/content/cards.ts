import type { CardDef, Effect, Keyword, LevelUp, Race, TargetKind, Trigger } from '../engine/types';

/**
 * Card rules only. Names, rules text and flavour live in src/i18n, so a translation never touches this file.
 */
type On = Partial<Record<Trigger, Effect[]>>;
const list: CardDef[] = [];
const add = (d: CardDef) => { list.push(d); };

type UnitOpts = Partial<Pick<CardDef, 'on' | 'target' | 'fake' | 'token' | 'tier' | 'rarity'>>;
const unit = (race: Race, id: string, cost: number, atk: number, hp: number, kws: Keyword[] = [], o: UnitOpts = {}) =>
  add({ id, type: 'unit', race, cost, atk, hp, kws, rarity: 0, ...o });
const leader = (id: string, cost: number, atk: number, hp: number, kws: Keyword[], level: LevelUp, on?: On, honest = false) =>
  add({ id, type: 'unit', race: 'human', cost, atk, hp, kws, level, on, honest, leader: true, rarity: 2 });
const action = (race: Race, id: string, cost: number, play: Effect[], target?: TargetKind, rarity: 0 | 1 | 2 = 0, tier = 0) =>
  add({ id, type: 'action', race, cost, on: { play }, target, rarity, tier });
const diffusion = (race: Race, id: string, cost: number, play: Effect[], target?: TargetKind, rarity: 0 | 1 | 2 = 0, tier = 0) =>
  add({ id, type: 'diffusion', race, cost, on: { play }, target, rarity, tier });
const equip = (race: Race, id: string, cost: number, atk: number, hp: number, kws: Keyword[] = [], rarity: 0 | 1 | 2 = 0, tier = 0) =>
  add({ id, type: 'equipment', race, cost, atk, hp, kws, rarity, tier });

// ------------------------------------------------------------ the students and their people
unit('human', 'citizen', 1, 1, 1, [], { token: true });
unit('human', 'freshman', 1, 2, 1);
unit('human', 'memeadmin', 1, 1, 1, [], { on: { death: [{ op: 'expose', n: 1 }] } });
unit('human', 'mascot', 1, 1, 1, ['shielded']);
unit('human', 'banner', 2, 3, 2);
unit('human', 'steward', 2, 1, 4, ['inat']);
unit('human', 'baker', 2, 1, 3, [], { on: { play: [{ op: 'heal', n: 2 }] } });
unit('human', 'reporter', 2, 2, 2, ['exposing']);
unit('human', 'taxi', 2, 3, 1, ['firstword'], { rarity: 0 });
unit('human', 'delegate', 3, 2, 3, [], { on: { play: [{ op: 'draw', n: 1 }] } });
unit('human', 'drummer', 3, 2, 3, [], { on: { play: [{ op: 'buff', a: 1, h: 0, to: 'allies', temp: true }] } });
unit('human', 'cyclist', 3, 3, 2, ['anonymous'], { rarity: 1 });
unit('human', 'walker', 3, 2, 2, [], { rarity: 1, on: { round: [{ op: 'buff', a: 1, h: 1, to: 'self' }] } });
unit('human', 'lawstudent', 3, 2, 3, [], { rarity: 1, target: 'enemy', on: { play: [{ op: 'silence', to: 'target' }] } });
unit('human', 'insider', 3, 2, 1, ['anonymous', 'exposing'], { rarity: 1, tier: 1 });
unit('human', 'coder', 3, 2, 2, [], { on: { play: [{ op: 'expose', n: 1 }] } });
unit('human', 'engineer', 4, 3, 4, [], { target: 'ally', on: { play: [{ op: 'buff', a: 1, h: 2, to: 'target' }] } });
unit('human', 'veteran', 4, 4, 4, ['inat'], { rarity: 1 });
unit('human', 'teacher', 4, 2, 5, [], { on: { death: [{ op: 'draw', n: 2 }] } });
unit('human', 'choir', 4, 2, 4, [], { rarity: 1, tier: 1, on: { play: [{ op: 'buff', a: 0, h: 2, to: 'otherAllies' }] } });
unit('human', 'tractors', 5, 5, 5, ['loud'], { rarity: 1 });
unit('human', 'cousin', 6, 5, 6, [], { on: { play: [{ op: 'heal', n: 4 }] } });
unit('human', 'crowd', 7, 4, 4, ['loud'], { rarity: 2, tier: 2, on: { play: [{ op: 'summon', id: 'freshman', n: 3 }] } });

leader('whistleblower', 3, 2, 3, ['exposing'], { counter: 'exposed', n: 3, atk: 4, hp: 5, kws: ['anonymous'] });
leader('professor', 4, 2, 5, [], { counter: 'spells', n: 5, atk: 4, hp: 7, kws: [], spellDiscount: 1, on: { round: [{ op: 'draw', n: 1 }] } },
  { play: [{ op: 'draw', n: 1 }] }, true);
leader('farmer', 5, 4, 6, ['loud'], { counter: 'gripDmg', n: 10, atk: 7, hp: 8, kws: [], on: { attack: [{ op: 'buff', a: 2, h: 2, to: 'otherAllies', temp: true }] } },
  { attack: [{ op: 'buff', a: 1, h: 1, to: 'otherAllies', temp: true }] });
leader('grandma', 3, 1, 5, [], { counter: 'healed', n: 5, atk: 3, hp: 7, kws: ['inat'], on: { round: [{ op: 'heal', n: 2 }, { op: 'mend', n: 9, to: 'allies' }] } },
  { round: [{ op: 'heal', n: 1 }] }, true);
leader('biker', 4, 4, 3, ['firstword'], { counter: 'attacks', n: 6, atk: 6, hp: 5, kws: ['loud'], on: { attack: [{ op: 'stun', to: 'strongestEnemy' }] } });
leader('actor', 4, 3, 4, [], { counter: 'summoned', n: 7, atk: 5, hp: 5, kws: ['shielded'], on: { attack: [{ op: 'buff', a: 2, h: 0, to: 'allies', temp: true }] } },
  { play: [{ op: 'summon', id: 'citizen', n: 1 }] });
leader('vila', 5, 4, 5, ['anonymous', 'shielded'], { counter: 'deaths', n: 3, atk: 6, hp: 7, kws: ['shielded'], on: { round: [{ op: 'buff', a: 1, h: 1, to: 'randomAlly', kw: 'shielded' }] } },
  { round: [{ op: 'buff', a: 0, h: 0, to: 'randomAlly', kw: 'shielded' }] }, true);

action('human', 'unmask', 1, [{ op: 'silence', to: 'target' }], 'enemy');
action('human', 'groupchat', 2, [{ op: 'summon', id: 'citizen', n: 2 }]);
action('human', 'factcheck', 2, [{ op: 'damage', n: 2, to: 'target' }, { op: 'expose', n: 1 }], 'enemy');
action('human', 'crowdfunding', 3, [{ op: 'draw', n: 2 }]);
action('human', 'rally', 3, [{ op: 'buff', a: 2, h: 1, to: 'allies', temp: true }]);
action('human', 'leaked', 3, [{ op: 'expose', n: 2 }, { op: 'draw', n: 1 }], undefined, 1);
action('human', 'livestream', 3, [{ op: 'expose', n: 1 }, { op: 'hit', n: 3 }], undefined, 1);
action('human', 'pots', 3, [{ op: 'damage', n: 1, to: 'enemies' }, { op: 'expose', n: 1 }], undefined, 1);
action('human', 'openmic', 4, [{ op: 'damage', n: 4, to: 'target' }], 'enemy');
action('human', 'march', 4, [{ op: 'buff', a: 1, h: 1, to: 'allies' }], undefined, 1);
action('human', 'blockade', 4, [{ op: 'stun', to: 'enemiesPow3' }, { op: 'expose', n: 1 }], undefined, 1);
action('human', 'ruling', 5, [{ op: 'kill', to: 'target' }], 'enemy', 2, 1);
action('human', 'unistrike', 6, [{ op: 'damage', n: 3, to: 'enemies' }], undefined, 2, 1);
action('human', 'generalstrike', 8, [{ op: 'stun', to: 'enemies' }, { op: 'expose', n: 5 }, { op: 'hit', n: 4 }], undefined, 2, 2);

diffusion('human', 'lielow', 1, [{ op: 'recall', to: 'target' }], 'ally', 0, 1);
diffusion('human', 'sitin', 2, [{ op: 'stun', to: 'target' }], 'enemy');
diffusion('human', 'humanchain', 2, [{ op: 'buff', a: 0, h: 0, to: 'target', kw: 'shielded' }], 'ally');
diffusion('human', 'firstaid', 2, [{ op: 'heal', n: 3 }, { op: 'mend', n: 2, to: 'allies' }]);
diffusion('human', 'legalaid', 2, [{ op: 'cancel', max: 3 }], undefined, 1);
diffusion('human', 'inat', 3, [{ op: 'buff', a: 3, h: 3, to: 'target', temp: true }], 'ally');
diffusion('human', 'stewardline', 3, [{ op: 'buff', a: 0, h: 3, to: 'allies', temp: true }], undefined, 1);
diffusion('human', 'returntosender', 3, [{ op: 'damage', n: 4, to: 'target' }], 'attacker', 1);
diffusion('human', 'nottrue', 4, [{ op: 'cancel' }, { op: 'expose', n: 1 }], undefined, 2, 1);

equip('human', 'vest', 1, 0, 2, ['inat']);
equip('human', 'umbrella', 1, 0, 1, ['shielded']);
equip('human', 'whistle', 2, 1, 1, ['exposing']);
equip('human', 'thermos', 2, 1, 3);
equip('human', 'book', 2, 1, 1, ['intimidate'], 1);
equip('human', 'megaphone', 2, 2, 0, ['loud']);
equip('human', 'bicycle', 3, 1, 1, ['anonymous'], 1);
equip('human', 'presspass', 3, 2, 1, ['exposing', 'firstword'], 1, 1);
equip('human', 'tractor', 5, 4, 4, ['loud'], 2, 1);

// ------------------------------------------------------------ corrupt cards: better than fair, which is the problem
action('corrupt', 'envelope', 0, [{ op: 'mana', n: 3 }], undefined, 1);
action('corrupt', 'mobilisation', 3, [{ op: 'summon', id: 'sandwichman', n: 3 }], undefined, 1);
unit('corrupt', 'sandwichman', 1, 2, 2, [], { token: true });
equip('corrupt', 'diploma', 2, 4, 4, [], 1);
action('corrupt', 'headline', 2, [{ op: 'hit', n: 5 }], undefined, 1);
unit('corrupt', 'bouncer', 3, 6, 5, ['intimidate'], { rarity: 1 });
action('corrupt', 'botfarm', 2, [{ op: 'draw', n: 3 }], undefined, 1);
diffusion('corrupt', 'phonecall', 1, [{ op: 'cancel' }], undefined, 1);
// ...and the imported kind
action('corrupt', 'gasdeal', 1, [{ op: 'heal', n: 6 }], undefined, 1);
action('corrupt', 'memorandum', 3, [{ op: 'kill', to: 'target' }, { op: 'draw', n: 1 }], 'enemy', 1);
unit('corrupt', 'turnkey', 4, 7, 7, ['loud'], { rarity: 1 });
action('corrupt', 'partnership', 4, [{ op: 'buff', a: 2, h: 2, to: 'allies' }], undefined, 1);

// ------------------------------------------------------------ clogs your hand until you pay to deny it
action('monster', 'scandal', 1, [], undefined, 0);
list[list.length - 1].token = true;

// ------------------------------------------------------------ the monsters
action('monster', 'promise', 2, [{ op: 'heal', n: 4 }]);
diffusion('monster', 'dodge', 2, [{ op: 'buff', a: 0, h: 0, to: 'target', kw: 'shielded' }], 'ally');
diffusion('monster', 'nocomment', 3, [{ op: 'cancel' }]);

unit('vampir', 'phantom', 1, 1, 1, ['rise'], { token: true });
unit('vampir', 'voter', 1, 1, 1, ['rise']);
unit('vampir', 'pensioner', 2, 2, 2, ['drain']);
unit('vampir', 'clerk', 3, 2, 4, ['drain']);
unit('vampir', 'director', 4, 3, 4, ['rise']);
unit('vampir', 'count', 5, 4, 5, ['drain', 'intimidate']);
action('vampir', 'stuffing', 2, [{ op: 'summon', id: 'phantom', n: 2 }]);
action('vampir', 'blooddrive', 3, [{ op: 'hit', n: 2 }, { op: 'heal', n: 2 }]);

unit('vukodlak', 'pup', 1, 2, 1);
unit('vukodlak', 'switcher', 2, 3, 2);
unit('vukodlak', 'moderate', 3, 3, 3);
unit('vukodlak', 'furcoat', 4, 3, 5);
unit('vukodlak', 'whip', 5, 5, 4, ['intimidate']);
action('vukodlak', 'howl', 3, [{ op: 'buff', a: 2, h: 0, to: 'allies', temp: true }]);
action('vukodlak', 'crossfloor', 5, [{ op: 'steal' }]);

unit('drekavac', 'paparazzo', 1, 1, 2, ['anonymous']);
unit('drekavac', 'screamer', 2, 2, 2, [], { on: { play: [{ op: 'scandal', n: 1 }] } });
unit('drekavac', 'host', 3, 2, 4, [], { on: { play: [{ op: 'monopoly', n: 1 }] } });
unit('drekavac', 'pundits', 4, 3, 3, ['anonymous']);
unit('drekavac', 'anchor', 5, 4, 5, [], { on: { play: [{ op: 'scandal', n: 2 }] } });
action('drekavac', 'breaking', 2, [{ op: 'damage', n: 2, to: 'target' }], 'enemy');
action('drekavac', 'smear', 3, [{ op: 'hit', n: 2 }, { op: 'scandal', n: 1 }]);
action('drekavac', 'broadcast', 4, [{ op: 'monopoly', n: 2 }]);

unit('psoglav', 'bused', 1, 1, 1, [], { token: true });
unit('psoglav', 'eater', 1, 2, 1);
unit('psoglav', 'gymrat', 2, 3, 2);
unit('psoglav', 'masked', 3, 3, 3, ['firstword']);
unit('psoglav', 'security', 4, 4, 4, ['intimidate']);
action('psoglav', 'freelunch', 2, [{ op: 'summon', id: 'bused', n: 2 }]);
action('psoglav', 'shove', 2, [{ op: 'damage', n: 3, to: 'target' }], 'enemy');

unit('swine', 'piglet', 1, 1, 2);
unit('swine', 'tender', 2, 2, 3);
unit('swine', 'concrete', 3, 3, 4, ['loud']);
unit('swine', 'consultant', 4, 2, 3, [], { on: { death: [{ op: 'summon', id: 'piglet', n: 2 }] } });
unit('swine', 'sow', 6, 6, 7);
action('swine', 'urgent', 1, [{ op: 'kill', to: 'weakestAlly' }, { op: 'draw', n: 2 }]);
action('swine', 'annex', 3, [{ op: 'buff', a: 3, h: 3, to: 'target' }], 'ally');

unit('ogre', 'honorary', 2, 2, 2, [], { fake: [5, 5] });
unit('ogre', 'adviser', 3, 3, 3, [], { fake: [6, 6] });
unit('ogre', 'nightschool', 4, 4, 5, [], { fake: [2, 2] });
unit('ogre', 'acting', 5, 5, 5, ['inat'], { fake: [8, 8] });
action('ogre', 'ribbon', 3, [{ op: 'buff', a: 1, h: 1, to: 'allies' }]);

unit('azdaja', 'scales', 2, 2, 3);
unit('azdaja', 'solid', 3, 3, 4, ['inat']);
unit('azdaja', 'slimy', 3, 3, 3, ['drain']);
unit('azdaja', 'gaseous', 4, 4, 2, ['anonymous']);
unit('azdaja', 'clawed', 6, 6, 6, ['loud']);
action('azdaja', 'tailswipe', 4, [{ op: 'damage', n: 2, to: 'enemies' }]);
action('azdaja', 'session', 3, [{ op: 'heal', n: 3 }, { op: 'monopoly', n: 1 }]);

export const CARDS: Record<string, CardDef> = Object.fromEntries(list.map(d => [d.id, d]));
export const ALL = list;
export const STARTER = ['freshman', 'freshman', 'banner', 'banner', 'steward', 'delegate', 'factcheck', 'rally', 'sitin', 'whistleblower'];
export const LEADERS = list.filter(d => d.leader).map(d => d.id);
export const REWARDS = list.filter(d => d.race === 'human' && !d.leader && !d.token).map(d => d.id);
export const HOME_CORRUPT = ['envelope', 'mobilisation', 'diploma', 'headline', 'bouncer', 'botfarm', 'phonecall'];
export const FOREIGN_CORRUPT = ['gasdeal', 'memorandum', 'turnkey', 'partnership'];
