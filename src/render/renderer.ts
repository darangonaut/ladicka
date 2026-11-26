import {
  Application,
  ColorMatrixFilter,
  Container,
  Graphics,
  Sprite,
  Text,
  Texture,
  TextureSource,
} from 'pixi.js';
import { NOTE_COLORS, NOTE_NAMES, type Note } from '@/game/notes';
import { TILE, type Dir, type SpriteId } from '@/game/types';
import type { Difficulty, PlacedObj, World } from '@/game/world';
import { Pix } from './pixels';
import { drawHero, drawSprite } from './sprites';
import { drawAreaTile, drawMap } from './tiles';

TextureSource.defaultOptions.scaleMode = 'nearest';

const tex = (p: Pix | HTMLCanvasElement) => Texture.from(p instanceof Pix ? p.canvas : p);

/** Matica farebnosti: 1 = plné farby, 0 = sivá (mierne studená). */
function colorMatrix(s: number): number[] {
  const g = 1 - s;
  const lr = 0.299 * g;
  const lg = 0.587 * g;
  const lb = 0.114 * g;
  const dim = 0.86 + 0.14 * s;
  const m = [
    (s + lr) * dim,
    lg * dim,
    lb * dim,
    0,
    0,
    lr * dim,
    (s + lg) * dim,
    lb * dim,
    0,
    0,
    lr * dim,
    lg * dim,
    (s + lb) * dim,
    0,
    0.03 * g,
    0,
    0,
    0,
    1,
    0,
  ];
  return m;
}

/** Nota (osminová) ako pixel art 7×9. */
function noteGlyph(): HTMLCanvasElement {
  const p = new Pix(8, 10);
  p.ascii(
    [
      '...ww...',
      '...www..',
      '...w.ww.',
      '...w..w.',
      '...w....',
      '...w....',
      '.www....',
      'wwww....',
      'www.....',
    ],
    { w: '#ffffff' },
    0,
    0,
  );
  p.outline('#1d1828');
  return p.canvas;
}

interface Float {
  node: Container;
  vy: number;
  life: number;
  max: number;
}

interface Particle {
  g: Graphics;
  vx: number;
  vy: number;
  life: number;
  max: number;
}

export class Renderer {
  readonly root = new Container();
  private world = new Container();
  private ground = new Sprite();
  private areas = new Container();
  private ents = new Container();
  private fx = new Container();
  private dark = new Sprite();
  private darkCanvas: HTMLCanvasElement | null = null;
  private darkTex: Texture | null = null;
  private groundTex: Texture[] = [];
  private filter = new ColorMatrixFilter();
  private grey = new ColorMatrixFilter();
  private hero = new Sprite();
  private heroTex = new Map<string, Texture>();
  private spriteTex = new Map<string, Texture>();
  private objSprites = new Map<string, Sprite>();
  private marks = new Map<string, Text>();
  private noteTex = Texture.from(noteGlyph());
  private floats: Float[] = [];
  private parts: Particle[] = [];
  private mapId = '';
  private areaKey: string | null = null;
  private color = 1;
  private time = 0;
  private shakeT = 0;
  /** Jas po kúzle Svetlo (dočasne zväčší svetlo hráčky). */
  private flash = 0;
  zoom = 3;
  playing = 0;

  constructor(private app: Application) {
    this.root.addChild(this.world);
    this.world.addChild(this.ground, this.areas, this.ents, this.fx, this.dark);
    this.ents.sortableChildren = true;
    this.ground.filters = [this.filter];
    this.areas.filters = [this.filter];
    this.hero.anchor.set(0.5, 1);
    this.ents.addChild(this.hero);
    app.stage.addChild(this.root);
  }

  private spriteTexture(id: SpriteId): Texture | null {
    if (this.spriteTex.has(id)) return this.spriteTex.get(id)!;
    const p = drawSprite(id);
    const t = p ? tex(p) : null;
    if (t) this.spriteTex.set(id, t);
    return t;
  }

  private heroTexture(dir: Dir, frame: number, playing: boolean): Texture {
    const key = `${dir}${frame}${playing ? 'p' : ''}`;
    let t = this.heroTex.get(key);
    if (!t) {
      t = tex(drawHero(dir, frame, playing));
      this.heroTex.set(key, t);
    }
    return t;
  }

  /** Postaví scénu pre aktuálnu mapu. */
  private build(w: World): void {
    this.mapId = w.map.def.id;
    for (const t of this.groundTex) t.destroy(true);
    this.groundTex = [tex(drawMap(w.map, 0)), tex(drawMap(w.map, 1))];
    this.ground.texture = this.groundTex[0]!;
    for (const s of this.objSprites.values()) s.destroy();
    for (const m of this.marks.values()) m.destroy();
    this.objSprites.clear();
    this.marks.clear();
    for (const o of w.map.objs) {
      if (o.def.kind === 'spawn' || o.def.kind === 'exit') continue;
      const s = new Sprite();
      s.anchor.set(0.5, 1);
      this.ents.addChild(s);
      this.objSprites.set(o.def.id, s);
      if (o.def.kind === 'tuner' || o.def.kind === 'teacher' || o.def.kind === 'duel') {
        const m = new Text({
          text: '',
          style: {
            fontFamily: 'Pixelify Sans',
            fontSize: 10,
            fill: 0xffffff,
            stroke: { color: 0x1d1828, width: 3 },
          },
        });
        m.anchor.set(0.5, 1);
        m.resolution = 4;
        this.ents.addChild(m);
        this.marks.set(o.def.id, m);
      }
    }
    this.areaKey = null;
    this.color = w.colorOf();
    for (const f of this.floats) f.node.destroy();
    this.floats = [];
  }

  /** Mosty z liany a ľad na vode podľa stavu cieľov. */
  private buildAreas(w: World): void {
    const key = w.map.objs
      .filter((o) => o.def.kind === 'target' && o.def.area)
      .map((o) => `${o.def.id}:${w.stateOf(o)}`)
      .join();
    if (key === this.areaKey) return;
    this.areaKey = key;
    this.areas.removeChildren().forEach((c) => c.destroy());
    for (const o of w.map.objs) {
      const d = o.def;
      if (d.kind !== 'target' || !d.area || !d.areaLook) continue;
      if (!d.states[w.stateOf(o)]?.walk) continue;
      const [ax, ay, aw, ah] = d.area;
      for (let y = ay; y < ay + ah; y++)
        for (let x = ax; x < ax + aw; x++) {
          if (w.map.tiles[y]?.[x] !== 'water') continue;
          const s = new Sprite(tex(drawAreaTile(d.areaLook, x, y)));
          s.position.set(x * TILE, y * TILE);
          this.areas.addChild(s);
        }
    }
  }

  layout(): void {
    const W = this.app.screen.width;
    const H = this.app.screen.height;
    this.zoom = Math.max(2, Math.min(6, Math.floor(Math.min(W / (TILE * 18), H / (TILE * 11)))));
    this.world.scale.set(this.zoom);
  }

  shake(t = 0.5): void {
    this.shakeT = t;
  }

  lightFlash(): void {
    this.flash = 1;
  }

  /** Stred objektu vo svete (px). */
  objCenter(w: World, id: string): [number, number] | null {
    if (id === 'player') return [w.x, w.y - 10];
    const o = w.find(id);
    if (!o) return null;
    const [ox, oy] = w.posOf(o);
    return [ox * TILE + TILE / 2, oy * TILE + 2];
  }

  /** Nota nad hlavou spievajúceho. Na vyšších obťažnostiach bez farby a názvu. */
  note(w: World, who: string, note: Note, diff: Difficulty, isPlayer: boolean): void {
    const at = this.objCenter(w, who);
    if (!at) return;
    const node = new Container();
    const s = new Sprite(this.noteTex);
    s.anchor.set(0.5, 1);
    const hide = !isPlayer && diff === 'master';
    s.tint = hide ? 0xc8ccd6 : NOTE_COLORS[note];
    node.addChild(s);
    if (isPlayer || diff === 'easy') {
      const label = new Text({
        text: NOTE_NAMES[note],
        style: {
          fontFamily: 'Pixelify Sans',
          fontSize: 8,
          fill: 0xffffff,
          stroke: { color: 0x1d1828, width: 3 },
        },
      });
      label.resolution = 4;
      label.anchor.set(0, 1);
      label.position.set(3, -3);
      node.addChild(label);
    }
    node.position.set(at[0] + (Math.random() * 8 - 4), at[1] - 6);
    this.fx.addChild(node);
    this.floats.push({ node, vy: -14, life: 1.3, max: 1.3 });
  }

  /** Iskričky (kúzlo, naladenie). */
  sparkle(x: number, y: number, colors: readonly number[], n = 18, speed = 40): void {
    for (let i = 0; i < n; i++) {
      const g = new Graphics().rect(-0.5, -0.5, 1.5, 1.5).fill(colors[i % colors.length]!);
      g.position.set(x, y);
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.fx.addChild(g);
      this.parts.push({ g, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 10, life: 0.9, max: 0.9 });
    }
  }

  sparkleAt(w: World, id: string, colors: readonly number[], n?: number): void {
    const at = this.objCenter(w, id);
    if (at) this.sparkle(at[0], at[1] + 6, colors, n);
  }

  /** Hlavné prekreslenie. */
  update(w: World, dt: number, diff: Difficulty): void {
    this.time += dt;
    if (w.map.def.id !== this.mapId) this.build(w);
    this.buildAreas(w);
    this.ground.texture = this.groundTex[Math.floor(this.time / 0.7) % 2]!;

    // Farebnosť sa mení plynule.
    const target = w.colorOf();
    this.color += (target - this.color) * Math.min(1, dt * 1.5);
    this.filter.matrix = colorMatrix(0.12 + 0.88 * this.color) as ColorMatrixFilter['matrix'];
    this.grey.matrix = colorMatrix(0.12 + 0.88 * this.color) as ColorMatrixFilter['matrix'];

    // Hráčka.
    const frame = w.moving ? Math.floor(w.walkTime / 0.16) % 2 : 0;
    this.playing = Math.max(0, this.playing - dt);
    this.hero.texture = this.heroTexture(w.dir, frame, this.playing > 0);
    this.hero.position.set(Math.round(w.x), Math.round(w.y + 4));
    this.hero.zIndex = w.y;

    for (const o of w.map.objs) this.updateObj(w, o, diff);

    // Plávajúce noty a iskry.
    this.floats = this.floats.filter((f) => {
      f.life -= dt;
      f.node.y += f.vy * dt;
      f.node.alpha = Math.min(1, f.life / (f.max * 0.4));
      if (f.life <= 0) f.node.destroy({ children: true });
      return f.life > 0;
    });
    this.parts = this.parts.filter((p) => {
      p.life -= dt;
      p.g.x += p.vx * dt;
      p.g.y += p.vy * dt;
      p.vy += 30 * dt;
      p.g.alpha = Math.max(0, p.life / p.max);
      if (p.life <= 0) p.g.destroy();
      return p.life > 0;
    });

    this.drawDark(w, dt);
    this.camera(w, dt);
  }

  private updateObj(w: World, o: PlacedObj, diff: Difficulty): void {
    const s = this.objSprites.get(o.def.id);
    if (!s) return;
    const d = o.def;
    const visible = w.visible(o);
    s.visible = visible;
    const mark = this.marks.get(d.id);
    if (mark) mark.visible = visible;
    if (!visible) return;
    let sprite: SpriteId = 'none';
    let tuned = true;
    switch (d.kind) {
      case 'npc':
      case 'teacher':
        sprite = d.sprite;
        tuned = d.kind === 'teacher' || w.colorOf() > 0.99;
        break;
      case 'tuner':
        sprite = d.sprite;
        tuned = w.isTuned(d.id);
        break;
      case 'duel':
        sprite = d.id === 'sum' && w.flags.has('song') ? 'sumHappy' : d.sprite;
        tuned = d.id === 'sum';
        break;
      case 'target':
        sprite = d.states[w.stateOf(o)]?.sprite ?? 'none';
        tuned = !!d.color && w.stateOf(o) === d.color;
        break;
      default:
    }
    const t = this.spriteTexture(sprite);
    s.visible = !!t;
    if (!t) return;
    s.texture = t;
    const [ox, oy] = w.posOf(o);
    let bob = 0;
    if (d.kind === 'tuner' && w.isTuned(d.id)) bob = Math.floor(this.time * 2 + ox) % 2;
    if (d.kind === 'duel') bob = Math.sin(this.time * 2.5) * 2;
    s.position.set(ox * TILE + TILE / 2, oy * TILE + TILE - bob);
    s.zIndex = oy * TILE + TILE / 2;
    s.filters = tuned ? null : [this.grey];
    s.alpha = d.kind === 'duel' && d.id !== 'sum' ? 0.72 + Math.sin(this.time * 3) * 0.1 : 1;
    if (d.kind === 'teacher' && d.sprite === 'fireflies') {
      s.x += Math.sin(this.time * 3) * 1.5;
      s.y += Math.cos(this.time * 2.2) * 1.5;
    }
    // Spiaci: „z“ nad hlavou.
    if (d.kind === 'target' && w.stateOf(o) === 'asleep' && Math.random() < 0.012) {
      const z = new Text({
        text: 'z',
        style: {
          fontFamily: 'Pixelify Sans',
          fontSize: 8,
          fill: 0xffffff,
          stroke: { color: 0x1d1828, width: 2 },
        },
      });
      z.resolution = 4;
      z.position.set(s.x + 3, s.y - 14);
      this.fx.addChild(z);
      this.floats.push({ node: z, vy: -8, life: 1.6, max: 1.6 });
    }
    if (mark) {
      let text = '';
      if (d.kind === 'tuner' && !w.isTuned(d.id) && w.has(d.need)) text = '♪?';
      if (d.kind === 'teacher' && !w.learned.includes(d.spell) && w.has(d.need)) text = '♫';
      if (d.kind === 'duel' && !w.flags.has(d.set)) text = '!';
      if (w.perf && w.perf.who === d.id)
        text = w.perf.kind === 'answer' ? '…' : w.perf.kind === 'compose' ? '♥' : '♪';
      mark.text = text;
      mark.position.set(s.x, s.y - 16 + Math.sin(this.time * 4) * 1.2);
      mark.zIndex = 100000;
      mark.tint = d.kind === 'duel' ? 0xffd166 : 0xffffff;
    }
    void diff;
  }

  /** Tma v jaskyni: svetlo okolo hráčky, svetlušiek a rozsvietených kryštálov (mäkké okraje). */
  private drawDark(w: World, dt: number): void {
    const on = !!w.map.def.dark && !w.flags.has('song');
    this.dark.visible = on;
    if (!on) return;
    // Polovičné rozlíšenie stačí, okraje sú mäkké.
    const S = 0.5;
    const W = Math.ceil(w.map.w * TILE * S);
    const H = Math.ceil(w.map.h * TILE * S);
    if (!this.darkCanvas || this.darkCanvas.width !== W || this.darkCanvas.height !== H) {
      this.darkCanvas = document.createElement('canvas');
      this.darkCanvas.width = W;
      this.darkCanvas.height = H;
      this.darkTex?.destroy(true);
      this.darkTex = Texture.from(this.darkCanvas);
      this.darkTex.source.scaleMode = 'linear';
      this.dark.texture = this.darkTex;
      this.dark.scale.set(1 / S);
    }
    this.flash = Math.max(0, this.flash - dt * 0.6);
    const lights: [number, number, number][] = [[w.x, w.y - 6, (2.8 + this.flash * 2.5) * TILE]];
    for (const o of w.map.objs) {
      if (!w.visible(o)) continue;
      const [ox, oy] = w.posOf(o);
      let r = 0;
      if (o.def.kind === 'target') r = o.def.states[w.stateOf(o)]?.glow ?? 0;
      if (o.def.kind === 'teacher' && o.def.sprite === 'fireflies') r = 2;
      if (o.def.kind === 'duel') r = 1.6;
      if (r > 0)
        lights.push([
          ox * TILE + TILE / 2,
          oy * TILE + TILE / 2,
          r * TILE * (1 + Math.sin(this.time * 2 + ox) * 0.04),
        ]);
    }
    const ctx = this.darkCanvas.getContext('2d')!;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(6, 3, 12, 0.94)';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'destination-out';
    for (const [x, y, r] of lights) {
      const g = ctx.createRadialGradient(x * S, y * S, 0, x * S, y * S, r * S);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.55, 'rgba(0,0,0,0.85)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x * S - r * S, y * S - r * S, r * 2 * S, r * 2 * S);
    }
    this.darkTex!.source.update();
  }

  private camera(w: World, dt: number): void {
    const W = this.app.screen.width / this.zoom;
    const H = this.app.screen.height / this.zoom;
    const mw = w.map.w * TILE;
    const mh = w.map.h * TILE;
    // Hráčka trochu nad stredom (dole je klaviatúra).
    let cx = w.x - W / 2;
    let cy = w.y - H * 0.42;
    cx = mw <= W ? (mw - W) / 2 : Math.max(0, Math.min(mw - W, cx));
    const bottomPad = 70 / this.zoom;
    cy =
      mh + bottomPad <= H
        ? (mh - H + bottomPad) / 2
        : Math.max(0, Math.min(mh - H + bottomPad, cy));
    let sx = 0;
    let sy = 0;
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      sx = (Math.random() - 0.5) * 3;
      sy = (Math.random() - 0.5) * 3;
    }
    this.world.position.set(Math.round((-cx + sx) * this.zoom), Math.round((-cy + sy) * this.zoom));
  }
}
