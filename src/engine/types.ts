export type Side = 0 | 1; // 0 = the student, 1 = the monsters
export type CardType = 'unit' | 'action' | 'diffusion' | 'equipment';
export type Race = 'human' | 'corrupt' | 'monster' | 'vampir' | 'vukodlak' | 'drekavac' | 'psoglav' | 'swine' | 'ogre' | 'azdaja';
export type Keyword =
  | 'loud' // excess damage carries through a blocker
  | 'anonymous' // only blocked by anonymous
  | 'inat' // takes 1 less damage
  | 'shielded' // ignores the first damage
  | 'firstword' // strikes first when attacking
  | 'exposing' // hitting Grip removes 1 Media Monopoly first
  | 'intimidate' // can't be blocked by units with 2 or less power
  | 'drain' // damage dealt heals own side
  | 'rise'; // returns once with 1 health

export type Where =
  | 'self' | 'target' | 'allies' | 'enemies' | 'otherAllies'
  | 'weakestAlly' | 'strongestEnemy' | 'randomAlly' | 'enemiesPow3';

export type Effect =
  | { op: 'damage'; n: number; to: Where }
  | { op: 'buff'; a: number; h: number; to: Where; temp?: boolean; kw?: Keyword }
  | { op: 'stun'; to: Where }
  | { op: 'kill'; to: Where }
  | { op: 'mend'; n: number; to: Where }
  | { op: 'silence'; to: Where }
  | { op: 'recall'; to: Where }
  | { op: 'steal' } // weakest enemy follower
  | { op: 'summon'; id: string; n: number }
  | { op: 'draw'; n: number }
  | { op: 'heal'; n: number }
  | { op: 'hit'; n: number } // the opposing side's Trust / Grip
  | { op: 'expose'; n: number }
  | { op: 'monopoly'; n: number }
  | { op: 'mana'; n: number }
  | { op: 'scandal'; n: number }
  | { op: 'cancel'; max?: number };

export type Trigger = 'play' | 'death' | 'attack' | 'round';
export type Counter = 'exposed' | 'spells' | 'gripDmg' | 'healed' | 'attacks' | 'summoned' | 'deaths';
export type TargetKind = 'ally' | 'enemy' | 'attacker';

export interface LevelUp {
  counter: Counter; n: number; atk: number; hp: number; kws: Keyword[];
  on?: Partial<Record<Trigger, Effect[]>>; spellDiscount?: number;
}
export interface CardDef {
  id: string; type: CardType; race: Race; cost: number;
  atk?: number; hp?: number; kws?: Keyword[];
  /** What a stamped diploma claims the unit is worth. */
  fake?: [number, number];
  target?: TargetKind; on?: Partial<Record<Trigger, Effect[]>>;
  leader?: boolean; honest?: boolean; level?: LevelUp;
  rarity: 0 | 1 | 2; token?: boolean;
  /** Unlock tier: 0 is always available. */
  tier?: number;
}

export interface Unit {
  uid: number; id: string; side: Side; owner: Side;
  atk: number; hp: number; dmg: number; tAtk: number; tHp: number;
  kws: Keyword[]; tKws: Keyword[]; equip: string[];
  shield: boolean; stunned: boolean; leveled: boolean; rose: boolean; silenced: boolean;
  fake: [number, number] | null;
}
export interface HandCard { uid: number; id: string }
export interface Player {
  face: number; maxFace: number; monopoly: number;
  mana: number; maxMana: number; bank: number;
  hand: HandCard[]; deck: string[]; discard: string[]; board: Unit[];
  counts: Record<Counter, number>; unitsPlayed: number;
}
export type Passive = 'vampir' | 'vukodlak' | 'drekavac' | 'psoglav' | 'swine' | 'ogre' | 'azdaja' | 'none';

export interface BattleMods {
  scandals?: number; defector?: boolean; enemyUnits?: string[]; enemyShield?: boolean; fewerCards?: number;
}
export interface BattleConfig {
  seed: number; deck: string[]; trust: number; maxTrust: number;
  enemy: { id: string; passive: Passive; deck: string[]; grip: number; monopoly: number; lag?: number };
  mods?: BattleMods; faculty?: 'drama';
}
export type Phase = 'mulligan' | 'main' | 'respond' | 'block' | 'clash' | 'over';
export interface Pending { side: Side; id: string; target?: number }
export interface Pair { a: number; b: number | null }

export interface GameEvent {
  t: 'play' | 'dmg' | 'face' | 'heal' | 'die' | 'summon' | 'level' | 'stun' | 'expose' | 'monopoly' | 'cancel'
    | 'round' | 'attack' | 'scandal' | 'steal' | 'rise' | 'reveal' | 'phase' | 'shield' | 'reshuffle' | 'passive' | 'buff' | 'moon';
  side?: Side; uid?: number; n?: number; id?: string;
}
export interface State {
  rng: number; uid: number; round: number; phase: Phase;
  token: Side; attacked: boolean; turn: Side; passes: number;
  pending: Pending | null; combat: Pair[] | null;
  players: [Player, Player]; enemyId: string; passive: Passive; headPhase: number;
  mods: BattleMods; faculty: string; winner: Side | null;
  /** Corrupt cards played this battle; the run layer turns this into Corruption. */
  dirty: number;
  /** Round in which the vampires last used their revival. */
  revived: number;
  events: GameEvent[];
}
export type Action =
  | { t: 'mulligan'; uids: number[] }
  | { t: 'play'; uid: number; target?: number }
  | { t: 'attack'; units: number[] }
  | { t: 'block'; pairs: Record<number, number> } // attacker uid -> blocker uid
  | { t: 'pass' };
