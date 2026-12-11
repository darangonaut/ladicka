import { midiToNote, type Note } from '@/game/notes';

/** Klávesy klavíra: stredný rad klávesnice = C D E F G A H C². */
export const NOTE_KEYS = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK'] as const;
export const NOTE_KEY_LABELS = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K'] as const;

export type Command = 'interact' | 'notebook' | 'menu';

/** Klávesnica: pohyb šípkami, tóny, príkazy. */
export class Keyboard {
  private held = new Set<string>();
  onNote: (note: Note) => void = () => {};
  onCommand: (cmd: Command) => void = () => {};
  onAny: () => void = () => {};
  /** Či hra práve zachytáva klávesy. Inak (úvod, menu, koniec) ostanú Tab, Enter a medzerník
   * prehliadaču, aby sa dalo ovládať tlačidlá klávesnicou; prejde len Esc/P (menu). */
  captures: () => boolean = () => true;

  constructor() {
    window.addEventListener('keydown', (e) => {
      if ((e.target as HTMLElement | null)?.tagName === 'INPUT') return;
      this.onAny();
      if (!this.captures()) {
        if (!e.repeat && (e.code === 'Escape' || e.code === 'KeyP')) this.onCommand('menu');
        return;
      }
      if (e.repeat) {
        if (e.code.startsWith('Arrow')) e.preventDefault();
        return;
      }
      this.held.add(e.code);
      const ni = (NOTE_KEYS as readonly string[]).indexOf(e.code);
      const digit = e.code.startsWith('Digit') ? Number(e.code.slice(5)) : NaN;
      if (ni >= 0 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        this.onNote(ni as Note);
        e.preventDefault();
        return;
      }
      if (digit >= 1 && digit <= 8) {
        this.onNote((digit - 1) as Note);
        return;
      }
      switch (e.code) {
        case 'Space':
        case 'Enter':
        case 'NumpadEnter':
          this.onCommand('interact');
          e.preventDefault();
          break;
        case 'KeyN':
        case 'Tab':
          this.onCommand('notebook');
          e.preventDefault();
          break;
        case 'Escape':
        case 'KeyP':
          this.onCommand('menu');
          break;
        default:
          if (e.code.startsWith('Arrow')) e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => this.held.delete(e.code));
    window.addEventListener('blur', () => this.held.clear());
  }

  /** Smer pohybu z držaných šípok. */
  move(): { dx: number; dy: number } {
    const h = this.held;
    return {
      dx: (h.has('ArrowRight') ? 1 : 0) - (h.has('ArrowLeft') ? 1 : 0),
      dy: (h.has('ArrowDown') ? 1 : 0) - (h.has('ArrowUp') ? 1 : 0),
    };
  }

  clear(): void {
    this.held.clear();
  }
}

export type MidiStatus =
  { kind: 'ok'; name: string } | { kind: 'none' } | { kind: 'denied' } | { kind: 'unsupported' };

/** Pripojený klavír cez Web MIDI. */
export class Midi {
  onNote: (note: Note) => void = () => {};
  private access: MIDIAccess | null = null;

  /** Požiada o prístup a prihlási sa na všetky vstupy. */
  async connect(): Promise<MidiStatus> {
    if (!('requestMIDIAccess' in navigator)) return { kind: 'unsupported' };
    try {
      this.access = await navigator.requestMIDIAccess();
    } catch {
      return { kind: 'denied' };
    }
    const bind = () => {
      for (const input of this.access!.inputs.values())
        input.onmidimessage = (e) => this.message(e);
    };
    bind();
    this.access.onstatechange = bind;
    const first = [...this.access.inputs.values()][0];
    return first ? { kind: 'ok', name: first.name ?? 'MIDI' } : { kind: 'none' };
  }

  private message(e: MIDIMessageEvent): void {
    const d = e.data;
    if (!d || d.length < 3) return;
    const cmd = d[0]! & 0xf0;
    // Note On s nenulovou silou úderu.
    if (cmd !== 0x90 || d[2] === 0) return;
    const note = midiToNote(d[1]!);
    if (note !== null) this.onNote(note);
  }
}
