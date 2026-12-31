import type { Passive } from '../engine/types';

export interface EnemyDef {
  id: string; passive: Passive; act: 0 | 1 | 2; kind: 'battle' | 'elite' | 'boss' | 'tutorial';
  grip: number; monopoly: number; deck: string[]; look: Look;
  /** Rounds the enemy's mana runs behind yours. */
  lag: number;
}
export type Look = 'vampir' | 'vukodlak' | 'drekavac' | 'psoglav' | 'swine' | 'ogre' | 'azdaja';
export const RACES: Look[] = ['vampir', 'vukodlak', 'drekavac', 'psoglav', 'swine', 'ogre', 'azdaja'];

/** 'voter*3 clerk*2' -> card list */
const deck = (s: string) => s.split(' ').flatMap(x => { const [id, n] = x.split('*'); return Array<string>(Number(n ?? 1)).fill(id); });
const e = (id: string, look: Look, act: 0 | 1 | 2, kind: EnemyDef['kind'], grip: number, monopoly: number, d: string): EnemyDef =>
  ({ id, look, passive: kind === 'tutorial' ? 'none' : look, act, kind, grip, monopoly, deck: deck(d), lag: 1 });

export const ENEMIES: EnemyDef[] = [
  e('tutorial', 'swine', 0, 'tutorial', 8, 0, 'piglet*5 tender*3 promise*2'),
  // Act 1: Serbia
  e('v1', 'vampir', 0, 'battle', 8, 0, 'voter*5 pensioner*3 clerk*2 stuffing promise*2 director'),
  e('w1', 'vukodlak', 0, 'battle', 10, 0, 'pup*4 switcher*3 moderate*3 furcoat howl promise dodge'),
  e('d1', 'drekavac', 0, 'battle', 7, 0, 'paparazzo*5 screamer*3 host*3 breaking'),
  e('p1', 'psoglav', 0, 'battle', 7, 0, 'eater*5 gymrat*3 masked*2 freelunch shove'),
  e('s1', 'swine', 0, 'battle', 11, 0, 'piglet*4 tender*3 concrete*2 consultant urgent annex promise'),
  e('v1e', 'vampir', 0, 'elite', 13, 0, 'voter*3 pensioner*3 clerk*3 director*2 count stuffing*2 blooddrive*2 dodge'),
  e('w1e', 'vukodlak', 0, 'elite', 13, 0, 'pup*3 switcher*3 moderate*3 furcoat*2 whip howl crossfloor*2 dodge'),
  e('p1e', 'psoglav', 0, 'elite', 14, 0, 'eater*4 gymrat*4 masked*3 security*2 freelunch*2 shove*2'),
  e('ogre', 'ogre', 0, 'boss', 15, 0, 'piglet*2 honorary*3 adviser*3 nightschool*2 acting*2 ribbon*2 promise dodge nocomment'),
  // Act 2: Belgrade
  e('v2', 'vampir', 1, 'battle', 11, 0, 'voter*3 pensioner*3 clerk*3 director*2 count*2 stuffing*2 blooddrive*2 nocomment'),
  e('w2', 'vukodlak', 1, 'battle', 12, 0, 'pup*2 switcher*3 moderate*3 furcoat*3 whip*2 howl*2 crossfloor nocomment'),
  e('d2', 'drekavac', 1, 'battle', 10, 1, 'paparazzo*4 screamer*3 host*2 pundits*2 anchor breaking*2 smear*2 dodge'),
  e('p2', 'psoglav', 1, 'battle', 13, 0, 'eater*3 gymrat*4 masked*3 security*3 freelunch*2 shove*3'),
  e('s2', 'swine', 1, 'battle', 15, 0, 'piglet*3 tender*3 concrete*3 consultant*2 sow*2 urgent annex*2 nocomment'),
  e('d2e', 'drekavac', 1, 'elite', 14, 1, 'paparazzo*3 screamer*3 host*3 pundits*3 anchor*2 breaking*3 smear*2 nocomment'),
  e('s2e', 'swine', 1, 'elite', 17, 1, 'piglet*3 tender*3 concrete*4 consultant*2 sow*2 urgent*2 annex*2 dodge*2'),
  e('p2e', 'psoglav', 1, 'elite', 16, 1, 'eater*3 gymrat*4 masked*4 security*4 freelunch*2 shove*3 dodge'),
  e('editor', 'drekavac', 1, 'boss', 17, 2, 'paparazzo*4 screamer*3 host*2 pundits*2 anchor*2 breaking*2 smear*2 broadcast nocomment promise'),
  // Act 3: the election
  e('returning', 'vampir', 2, 'boss', 16, 1, 'voter*3 pensioner*3 clerk*3 director*3 count*3 stuffing*3 blooddrive*2 nocomment dodge'),
  e('moderator', 'vukodlak', 2, 'boss', 17, 1, 'pup*2 switcher*3 moderate*4 furcoat*3 whip*3 howl*2 crossfloor*2 nocomment dodge'),
  e('azdaja', 'azdaja', 2, 'boss', 24, 1, 'scales*5 solid*4 slimy*3 gaseous*2 clawed tailswipe session nocomment dodge*2'),
];
export const enemy = (id: string) => ENEMIES.find(x => x.id === id)!;
export const TOURNAMENT = ['returning', 'moderator', 'azdaja'] as const;
