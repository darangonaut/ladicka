import type { Note } from './notes';
import type { Cast, SpellId } from './spells';

export const TILE = 16;

/** Smer pohľadu. */
export type Dir = 'down' | 'up' | 'left' | 'right';

/** Druhy dlaždíc (vzhľad aj priechodnosť). */
export type TileKind =
  | 'grass'
  | 'flowers'
  | 'path'
  | 'water'
  | 'tree'
  | 'bush'
  | 'wall'
  | 'roof'
  | 'door'
  | 'window'
  | 'fence'
  | 'bridge'
  | 'rock'
  | 'floor'
  | 'iwall'
  | 'sand'
  | 'snow'
  | 'ice'
  | 'cave'
  | 'cwall'
  | 'void'
  | 'stone'
  | 'pine'
  | 'shelf'
  | 'rug';

/** Vzhľad postáv a predmetov (kreslené v src/render/sprites.ts). */
export type SpriteId =
  | 'grandpa'
  | 'baker'
  | 'postman'
  | 'boy'
  | 'bandmaster'
  | 'girl2'
  | 'guard'
  | 'mayor'
  | 'fisher'
  | 'kids'
  | 'rooster'
  | 'owl'
  | 'boar'
  | 'hedgehog'
  | 'squirrel'
  | 'hare'
  | 'woodpecker'
  | 'duck'
  | 'otter'
  | 'snowman'
  | 'musicbox'
  | 'chest'
  | 'chestOpen'
  | 'bluebell'
  | 'chimes'
  | 'fireflies'
  | 'thorns'
  | 'stump'
  | 'iceblock'
  | 'crystal'
  | 'crystalLit'
  | 'gate'
  | 'gateOpen'
  | 'echo'
  | 'sum'
  | 'sumHappy'
  | 'bell'
  | 'sign'
  | 'well'
  | 'none';

/** Hlas (zafarbenie spevu) postavy. */
export type Voice = 'voice' | 'low' | 'high' | 'bird' | 'box' | 'echo' | 'chime';

/** Riadok rozhovoru: kľúč textu (src/ui/texts.ts) s podmienkami. */
export interface TalkLine {
  /** Kľúč textu. */
  say: string;
  /** Platí len so všetkými týmito príznakmi. */
  if?: string[];
  /** Neplatí, ak je niektorý z týchto príznakov. */
  unless?: string[];
  /** Po rozhovore nastaví príznak. */
  set?: string;
}

/** Odozva cieľa na kúzlo. */
export interface Response {
  /** Nový stav objektu. */
  to: string;
  /** Kúzlo funguje len z týchto stavov (predvolene z každého okrem cieľového). */
  from?: string[];
  set?: string;
  say?: string;
  /** Kúzlo zaberie len so všetkými týmito príznakmi (inak `locked`). */
  need?: string[];
  locked?: string;
}

/** Vzhľad a vlastnosti objektu v danom stave. */
export interface StateLook {
  sprite: SpriteId;
  solid?: boolean;
  /** Posun voči pôvodnej pozícii (v dlaždiciach). */
  dx?: number;
  dy?: number;
  /** Plocha (area) je v tomto stave priechodná (most, ľad). */
  walk?: boolean;
  /** Svieti (v tmavej jaskyni), polomer v dlaždiciach. */
  glow?: number;
}

interface ObjBase {
  /** Znak v mape, kde objekt stojí. */
  ch: string;
  id: string;
  /** Dlaždica pod objektom. */
  under?: TileKind;
  /** Objekt sa ukáže až s týmito príznakmi. */
  when?: string[];
  /** Objekt zmizne s niektorým z týchto príznakov. */
  gone?: string[];
}

export interface NpcDef extends ObjBase {
  kind: 'npc';
  sprite: SpriteId;
  talk: TalkLine[];
}

/** Učiteľ melódie: predmet alebo tvor, ktorý zaspieva kúzlo. */
export interface TeacherDef extends ObjBase {
  kind: 'teacher';
  sprite: SpriteId;
  voice: Voice;
  spell: SpellId;
  /** Potrebné príznaky (inak `locked`). */
  need?: string[];
  locked?: string;
  /** Text po naučení. */
  learned: string;
}

/** Rozladená postava: zaspieva frázu, hráčka ju zopakuje. */
export interface TunerDef extends ObjBase {
  kind: 'tuner';
  sprite: SpriteId;
  voice: Voice;
  phrase: Note[];
  /** Úvod pred prvou frázou. */
  intro: string;
  thanks: string;
  /** Po naladení. */
  after: string;
  need?: string[];
  locked?: string;
}

/** Súboj s Ozvenou: opakovanie predlžujúcich sa fráz. */
export interface DuelDef extends ObjBase {
  kind: 'duel';
  sprite: SpriteId;
  voice: Voice;
  /** Dĺžka prvej a poslednej frázy. */
  from: number;
  to: number;
  intro: string;
  win: string;
  set: string;
  /** Nepovinná posledná úloha: hráčka zahrá vlastnú melódiu (Šum). */
  compose?: string;
}

/** Cieľ kúziel: brána, liana, ľad, kryštál, spiaci strážca… */
export interface TargetDef extends ObjBase {
  kind: 'target';
  start: string;
  states: Record<string, StateLook>;
  on: Partial<Record<Cast, Response>>;
  /** Plocha v dlaždiciach [x, y, šírka, výška] (napr. jazero, potok). */
  area?: [number, number, number, number];
  /** Text pri rozhovore podľa stavu. */
  talk?: Record<string, string>;
  /** Vzhľad priechodnej plochy (most z liany alebo ľad). */
  areaLook?: 'vine' | 'ice';
  /** Stav, ktorý vracia mape farbu (napr. rozsvietený kryštál). */
  color?: string;
}

/** Prechod na inú mapu. */
export interface ExitDef extends ObjBase {
  kind: 'exit';
  to: string;
  /** Znak cieľového miesta v cieľovej mape. */
  spawn: string;
  need?: string[];
  blocked?: string;
}

/** Miesto príchodu (neviditeľné). */
export interface SpawnDef extends ObjBase {
  kind: 'spawn';
}

export type ObjDef = NpcDef | TeacherDef | TunerDef | DuelDef | TargetDef | ExitDef | SpawnDef;

export interface MapDef {
  id: string;
  /** Kľúč názvu v texts. */
  name: string;
  /** Riadky mapy (všetky rovnako dlhé). */
  rows: string[];
  objects: ObjDef[];
  /** Hudba mapy (index akordov v audiu). */
  music: number;
  /** Tma (jaskyňa): hráčka vidí len okolo seba a pri svetlách. */
  dark?: boolean;
  /** Mapa je farebná od začiatku (dielňa). */
  colorful?: boolean;
  /** Text pri prvom príchode. */
  enter?: string;
}

/** Udalosti pre vykreslenie, zvuk a rozhranie. */
export type Ev =
  | { type: 'dialog'; key: string; who?: string }
  | { type: 'note'; note: Note; who: 'player' | string; voice?: Voice }
  | { type: 'learn'; spell: SpellId }
  | { type: 'cast'; cast: Cast; target: string | null }
  | { type: 'tuned'; id: string }
  | { type: 'miss'; id: string }
  | { type: 'roundWin'; id: string; round: number }
  | { type: 'duelWin'; id: string }
  | { type: 'map'; to: string }
  | { type: 'blocked'; key: string }
  | { type: 'state'; id: string; state: string }
  | { type: 'listen'; id: string }
  | { type: 'answer'; id: string; length: number }
  | { type: 'composeStart'; id: string }
  | { type: 'composed'; id: string; notes: Note[] }
  | { type: 'reverseFound' }
  | { type: 'ending' };
