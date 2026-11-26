import { SPELLS, type SpellId } from './spells';
import type { Difficulty, SaveState } from './world';

/** Rozhranie úložiska (localStorage alebo náhrada v testoch). */
export interface Store {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const KEY = 'ladicka.save';
const DIFFS: Difficulty[] = ['easy', 'normal', 'master'];
const DIRS = ['down', 'up', 'left', 'right'] as const;

/** Načíta uloženú hru; poškodené alebo chýbajúce dáta = null. */
export function loadGame(store: Store | null): SaveState | null {
  if (!store) return null;
  try {
    const raw: unknown = JSON.parse(store.getItem(KEY) ?? 'null');
    if (!raw || typeof raw !== 'object') return null;
    const r = raw as Partial<SaveState>;
    if (typeof r.map !== 'string' || typeof r.x !== 'number' || typeof r.y !== 'number')
      return null;
    return {
      map: r.map,
      x: r.x,
      y: r.y,
      dir: DIRS.includes(r.dir as (typeof DIRS)[number]) ? r.dir! : 'down',
      flags: Array.isArray(r.flags)
        ? r.flags.filter((f): f is string => typeof f === 'string')
        : [],
      learned: Array.isArray(r.learned)
        ? r.learned.filter((s): s is SpellId => typeof s === 'string' && s in SPELLS)
        : [],
      objs:
        r.objs && typeof r.objs === 'object'
          ? Object.fromEntries(Object.entries(r.objs).filter(([, v]) => typeof v === 'string'))
          : {},
      difficulty: DIFFS.includes(r.difficulty as Difficulty) ? r.difficulty! : 'normal',
      name: typeof r.name === 'string' && r.name.trim() ? r.name.trim().slice(0, 16) : 'Viola',
      time: typeof r.time === 'number' && Number.isFinite(r.time) ? r.time : 0,
    };
  } catch {
    return null;
  }
}

export function writeGame(store: Store | null, state: SaveState): void {
  try {
    store?.setItem(KEY, JSON.stringify(state));
  } catch {
    // Plné alebo zakázané úložisko: hra pokračuje bez uloženia.
  }
}

export function clearGame(store: Store | null): void {
  try {
    store?.removeItem(KEY);
  } catch {
    // ignorovať
  }
}

export interface Settings {
  muted: boolean;
  /** Pri hre na pripojený klavír (MIDI) prehrávať aj zvuk hry. */
  midiSound: boolean;
}

const SKEY = 'ladicka.settings';

export function loadSettings(store: Store | null): Settings {
  try {
    const raw = JSON.parse(store?.getItem(SKEY) ?? '{}') as Partial<Settings>;
    return { muted: raw.muted === true, midiSound: raw.midiSound === true };
  } catch {
    return { muted: false, midiSound: false };
  }
}

export function writeSettings(store: Store | null, s: Settings): void {
  try {
    store?.setItem(SKEY, JSON.stringify(s));
  } catch {
    // ignorovať
  }
}
