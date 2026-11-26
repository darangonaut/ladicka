/** Malé plátno na kreslenie pixelov. */
export class Pix {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;

  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = w;
    this.canvas.height = h;
    this.ctx = this.canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = false;
  }

  px(x: number, y: number, color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  }

  rect(x: number, y: number, w: number, h: number, color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  /** ASCII maska: každý znak = farba z palety, „.“ = priehľadné. Zarovnané nadol a na stred. */
  ascii(rows: readonly string[], pal: Record<string, string>, ox = 0, oy?: number): void {
    const top = oy ?? this.h - rows.length;
    rows.forEach((row, y) => {
      [...row].forEach((ch, x) => {
        const c = pal[ch];
        if (c) this.px(ox + x, top + y, c);
      });
    });
  }

  /** Obrys okolo nepriehľadných pixelov (štýl 16-bit hier). */
  outline(color = '#1d1828'): void {
    const img = this.ctx.getImageData(0, 0, this.w, this.h);
    const d = img.data;
    const solid = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < this.w && y < this.h && d[(y * this.w + x) * 4 + 3]! > 0;
    const marks: [number, number][] = [];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (solid(x, y)) continue;
        if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))
          marks.push([x, y]);
      }
    for (const [x, y] of marks) this.px(x, y, color);
  }

  /** Zrkadlová kópia (vľavo ↔ vpravo). */
  flipped(): Pix {
    const p = new Pix(this.w, this.h);
    p.ctx.translate(this.w, 0);
    p.ctx.scale(-1, 1);
    p.ctx.drawImage(this.canvas, 0, 0);
    return p;
  }
}

/** Jednoduchý deterministický šum podľa súradníc. */
export function hash2(x: number, y: number, seed = 0): number {
  let h = Math.imul(x * 374761393 + y * 668265263 + seed * 2147483647, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Spoločná paleta ASCII masiek. */
export const PAL: Record<string, string> = {
  k: '#1d1828',
  w: '#f6f2e6',
  r: '#d9433b',
  R: '#9c2a2e',
  o: '#ef8b33',
  y: '#f5d04a',
  g: '#5bb84f',
  G: '#2f7a3d',
  b: '#8d5a34',
  B: '#5a3822',
  n: '#c99b62',
  f: '#ecdcb6',
  p: '#f3a2b4',
  e: '#a3a9b3',
  E: '#626a78',
  u: '#4d7fdb',
  U: '#2e4f9e',
  c: '#86dcec',
  l: '#d6f3fb',
  s: '#f3c49e',
  v: '#9d6ad9',
  V: '#5d3a9a',
};
