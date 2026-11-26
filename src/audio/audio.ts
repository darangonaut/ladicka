import { NOTE_FREQ, type Note } from '@/game/notes';
import type { Voice } from '@/game/types';

/**
 * Syntetizovaný zvuk (Web Audio), žiadne súbory.
 * Klavír hráčky, hlasy postáv, hudba mapy (rozladená, kým mapa nie je naladená) a efekty.
 */

/** Akordy hudby máp (Hz): dielňa, Notovice, les, jazero, jaskyňa. */
const SONGS: { chords: number[][]; tempo: number }[] = [
  {
    tempo: 0.42,
    chords: [
      [261.63, 329.63, 392.0],
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
    ],
  },
  {
    tempo: 0.36,
    chords: [
      [261.63, 329.63, 392.0],
      [196.0, 246.94, 293.66],
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
    ],
  },
  {
    tempo: 0.44,
    chords: [
      [146.83, 220.0, 293.66],
      [130.81, 196.0, 261.63],
      [174.61, 220.0, 261.63],
      [146.83, 196.0, 246.94],
    ],
  },
  {
    tempo: 0.5,
    chords: [
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
      [164.81, 196.0, 246.94],
    ],
  },
  {
    tempo: 0.56,
    chords: [
      [110.0, 164.81, 220.0],
      [98.0, 146.83, 196.0],
      [116.54, 174.61, 233.08],
      [110.0, 164.81, 207.65],
    ],
  },
];

export class Audio {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private music!: GainNode;
  private sfx!: GainNode;
  private echoIn!: GainNode;
  private song = 0;
  private color = 1;
  private step = 0;
  private nextAt = 0;
  private timer = 0;
  muted = false;

  /** Spustí sa pri prvej interakcii (prehliadače blokujú zvuk vopred). */
  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.85;
    const comp = ctx.createDynamicsCompressor();
    this.master.connect(comp).connect(ctx.destination);
    this.music = ctx.createGain();
    this.music.gain.value = 0.22;
    this.sfx = ctx.createGain();
    this.sfx.gain.value = 0.6;
    // Dozvuk: dve oneskorenia so spätnou väzbou.
    const wet = ctx.createGain();
    wet.gain.value = 0.28;
    for (const [time, fbv] of [
      [0.23, 0.32],
      [0.37, 0.25],
    ] as const) {
      const d = ctx.createDelay(1);
      d.delayTime.value = time;
      const fb = ctx.createGain();
      fb.gain.value = fbv;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2400;
      d.connect(lp).connect(fb).connect(d);
      this.sfx.connect(d);
      this.music.connect(d);
      lp.connect(wet);
    }
    wet.connect(this.master);
    this.music.connect(this.master);
    this.sfx.connect(this.master);
    // Ozvena (pre Ozvenu a Šum): výrazné opakovanie.
    this.echoIn = ctx.createGain();
    const ed = ctx.createDelay(1);
    ed.delayTime.value = 0.26;
    const efb = ctx.createGain();
    efb.gain.value = 0.45;
    this.echoIn.connect(ed).connect(efb).connect(ed);
    ed.connect(this.sfx);
    this.echoIn.connect(this.sfx);
    this.nextAt = ctx.currentTime + 0.3;
    this.timer = window.setInterval(() => this.schedule(), 100);
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.85, this.ctx.currentTime, 0.05);
  }

  /** Hudba mapy a jej farebnosť (0 = rozladená, 1 = čistá). */
  setSong(song: number, color: number): void {
    this.song = Math.max(0, Math.min(SONGS.length - 1, song));
    this.color = color;
  }

  /** Plánovanie hudby dopredu (presné časovanie). */
  private schedule(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const song = SONGS[this.song]!;
    while (this.nextAt < ctx.currentTime + 0.3) {
      const t = this.nextAt;
      const chord = song.chords[Math.floor(this.step / 8) % song.chords.length]!;
      const beat = this.step % 8;
      // Rozladenie: čím menej farby, tým falošnejšie tóny (v centoch).
      const detune = () => (1 - this.color) * (Math.random() * 70 - 35);
      if (beat === 0) for (const f of chord) this.pad(f / 2, t, song.tempo * 8, detune());
      const arp = [0, 1, 2, 1, 0, 2, 1, 2];
      if (beat % 2 === 0 || this.color > 0.5) {
        const f = chord[arp[beat]!]! * (beat >= 4 && this.color > 0.3 ? 2 : 1);
        const vol = 0.05 + 0.08 * this.color;
        this.pluck(f, t, vol, detune());
      }
      // Melódia sa pridá, keď je mapa farebná.
      if (this.color > 0.65 && beat === 3)
        this.pluck(chord[2]! * 2, t, 0.05 * this.color, 0, 'triangle');
      this.nextAt += song.tempo;
      this.step++;
    }
  }

  private pad(freq: number, t: number, dur: number, cents: number): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = freq;
    o.detune.value = cents;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.6);
    g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g).connect(this.music);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private pluck(
    freq: number,
    t: number,
    vol: number,
    cents: number,
    type: OscillatorType = 'sine',
  ): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    o.detune.value = cents;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.9);
    o.connect(g).connect(this.music);
    o.start(t);
    o.stop(t + 1);
  }

  /** Klavír hráčky. */
  piano(note: Note): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const f = NOTE_FREQ[note];
    const out = ctx.createGain();
    out.gain.value = 0.55;
    out.connect(this.sfx);
    [
      [1, 0.6, 1.6],
      [2, 0.22, 1.0],
      [3, 0.09, 0.6],
      [4, 0.05, 0.4],
    ].forEach(([mult, vol, dec]) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f * mult!;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol!, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0005, t + dec!);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + dec! + 0.05);
    });
  }

  /** Spev postavy alebo predmetu. */
  sing(note: Note, voice: Voice): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    let f: number = NOTE_FREQ[note];
    const dest = voice === 'echo' ? this.echoIn : this.sfx;
    if (voice === 'low') f /= 2;
    if (voice === 'bird') f *= 2;
    if (voice === 'chime' || voice === 'box') {
      // Zvonček: čisté tóny s nesúzvučným alikvotom.
      const mult = voice === 'box' ? 2 : 4;
      for (const [m, v, d] of [
        [1, 0.3, 1.4],
        [2.76, 0.08, 0.6],
      ] as const) {
        const o = ctx.createOscillator();
        o.frequency.value = f * (mult / 2) * m;
        const g = ctx.createGain();
        g.gain.setValueAtTime(v, t);
        g.gain.exponentialRampToValueAtTime(0.0005, t + d);
        o.connect(g).connect(dest);
        o.start(t);
        o.stop(t + d + 0.05);
      }
      return;
    }
    const o = ctx.createOscillator();
    o.type = voice === 'echo' ? 'square' : voice === 'bird' ? 'sine' : 'triangle';
    o.frequency.value = f;
    // Vibrato.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = voice === 'bird' ? 11 : 5.5;
    const lg = ctx.createGain();
    lg.gain.value = f * (voice === 'bird' ? 0.02 : 0.008);
    lfo.connect(lg).connect(o.frequency);
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = voice === 'echo' ? 900 : 2600;
    const g = ctx.createGain();
    const vol = voice === 'echo' ? 0.12 : voice === 'bird' ? 0.2 : 0.3;
    const dur = voice === 'bird' ? 0.22 : 0.42;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.04);
    g.gain.setValueAtTime(vol, t + dur - 0.1);
    g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(filt).connect(g).connect(dest);
    o.start(t);
    lfo.start(t);
    o.stop(t + dur + 0.02);
    lfo.stop(t + dur + 0.02);
  }

  private tone(
    freq: number,
    at: number,
    dur: number,
    vol: number,
    type: OscillatorType = 'sine',
  ): void {
    const ctx = this.ctx!;
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    o.connect(g).connect(this.sfx);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  /** Naladená postava: vzostupné arpeggio. */
  success(): void {
    if (!this.ctx) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      this.tone(f, i * 0.08, 0.6, 0.18, 'triangle'),
    );
  }

  /** Chyba: jemné „hm-hm“. */
  miss(): void {
    if (!this.ctx) return;
    this.tone(220, 0, 0.25, 0.14, 'triangle');
    this.tone(196, 0.16, 0.35, 0.14, 'triangle');
  }

  /** Nové kúzlo: trblietky. */
  learn(): void {
    if (!this.ctx) return;
    [783.99, 987.77, 1174.66, 1567.98, 1975.53].forEach((f, i) => this.tone(f, i * 0.06, 0.8, 0.1));
  }

  /** Kúzlo zaúčinkovalo (alebo nie). */
  cast(hit: boolean): void {
    if (!this.ctx) return;
    if (hit)
      [1046.5, 1318.5, 1568, 2093].forEach((f, i) => this.tone(f, 0.05 + i * 0.05, 0.7, 0.08));
    else this.tone(330, 0.05, 0.3, 0.06, 'triangle');
  }

  /** Zvon na veži (víťazstvo nad Ozvenou). */
  bell(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    for (let i = 0; i < 3; i++)
      for (const [m, v] of [
        [1, 0.25],
        [2.4, 0.1],
        [3.9, 0.05],
      ] as const)
        this.tone(196 * m, i * 0.9, 2.6, v);
  }

  /** Šum: biely šum s filtrom (príchod Šumu). */
  noise(dur = 1.4): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(2400, ctx.currentTime);
    f.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + dur);
    const g = ctx.createGain();
    g.gain.value = 0.35;
    src.connect(f).connect(g).connect(this.sfx);
    src.start();
  }

  /** Prechod medzi mapami. */
  whoosh(): void {
    if (!this.ctx) return;
    this.tone(392, 0, 0.3, 0.06);
    this.tone(523.25, 0.08, 0.4, 0.06);
  }

  /** Klik rozhrania. */
  blip(): void {
    if (!this.ctx) return;
    this.tone(880, 0, 0.06, 0.05, 'square');
  }

  dispose(): void {
    window.clearInterval(this.timer);
  }
}
