/**
 * Tóny hry: biele klávesy jednej oktávy C D E F G A H C² (0–7).
 * Česká notácia: „H“ namiesto anglického „B“.
 */
export type Note = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export const NOTE_COUNT = 8;
export const NOTE_NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'H', 'C²'] as const;

/** Frekvencie (Hz): C4 až C5. */
export const NOTE_FREQ = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25] as const;

/** Farby tónov (ako farebné zvonkohry pre deti): C červená … H fialová, C² opäť červená. */
export const NOTE_COLORS = [
  0xe8433f, 0xf28c28, 0xf5d23a, 0x5cc04f, 0x3fbfc0, 0x3f7fe0, 0x9b5de5, 0xff6b8a,
] as const;

export function isNote(n: number): n is Note {
  return Number.isInteger(n) && n >= 0 && n < NOTE_COUNT;
}

/** Biele klávesy podľa triedy tónu (C=0 … H=11); čierne klávesy = null. */
const WHITE: Record<number, Note> = { 0: 0, 2: 1, 4: 2, 5: 3, 7: 4, 9: 5, 11: 6 };

/**
 * MIDI číslo na tón hry. Akákoľvek oktáva sa zloží do jednej; C od C5 (72) vyššie je
 * vysoké C², nižšie obyčajné C. Čierne klávesy hra nepoužíva.
 */
export function midiToNote(midi: number): Note | null {
  if (!Number.isInteger(midi) || midi < 0 || midi > 127) return null;
  const pc = midi % 12;
  if (pc === 0) return midi >= 72 ? 7 : 0;
  return WHITE[pc] ?? null;
}

/** Text melódie, napr. „C E G C²“. */
export function notesText(notes: readonly Note[]): string {
  return notes.map((n) => NOTE_NAMES[n]).join(' ');
}

export function sameNotes(a: readonly Note[], b: readonly Note[]): boolean {
  return a.length === b.length && a.every((n, i) => n === b[i]);
}
