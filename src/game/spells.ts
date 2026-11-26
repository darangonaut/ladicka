import { sameNotes, type Note } from './notes';

/**
 * Kúzelné melódie (ako „drafty“ v hre Loom): štyri tóny. Zahrané odzadu robia opak.
 * Učí sa ich hráčka počúvaním sveta.
 */
export type SpellId = 'open' | 'wake' | 'grow' | 'freeze' | 'light';

export interface SpellDef {
  id: SpellId;
  notes: readonly Note[];
}

export const SPELLS: Record<SpellId, SpellDef> = {
  /** Akord nahor — niečo sa otvára. Odzadu: zavri. */
  open: { id: 'open', notes: [0, 2, 4, 7] },
  /** Kohútí budíček. Odzadu: ukolébavka (uspi). */
  wake: { id: 'wake', notes: [4, 2, 4, 7] },
  /** Stupnica nahor — rastie. Odzadu: vädne. */
  grow: { id: 'grow', notes: [1, 2, 3, 4] },
  /** Padajúce tóny — mráz. Odzadu: topí. */
  freeze: { id: 'freeze', notes: [7, 5, 3, 1] },
  /** Svetlo. Odzadu: tma. */
  light: { id: 'light', notes: [2, 4, 5, 7] },
};

export const SPELL_ORDER: readonly SpellId[] = ['open', 'wake', 'grow', 'freeze', 'light'];

/** Kúzlo s smerom: `open` alebo obrátené `~open`. */
export type Cast = `${SpellId}` | `~${SpellId}`;

export function castOf(id: SpellId, reversed: boolean): Cast {
  return reversed ? `~${id}` : id;
}

export function castNotes(cast: Cast): Note[] {
  const reversed = cast.startsWith('~');
  const def = SPELLS[cast.replace('~', '') as SpellId];
  return reversed ? [...def.notes].reverse() : [...def.notes];
}

/**
 * Hľadá, či posledné zahraté tóny tvoria niektoré známe kúzlo (aj odzadu).
 * Vracia kúzlo alebo null.
 */
export function matchCast(buffer: readonly Note[], known: readonly SpellId[]): Cast | null {
  for (const id of known) {
    const notes = SPELLS[id].notes;
    if (buffer.length < notes.length) continue;
    const tail = buffer.slice(buffer.length - notes.length);
    if (sameNotes(tail, notes)) return castOf(id, false);
    if (sameNotes(tail, [...notes].reverse())) return castOf(id, true);
  }
  return null;
}
