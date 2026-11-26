import type { Note } from './notes';
import { sameNotes } from './notes';
import { castNotes, matchCast, SPELLS, type Cast, type SpellId } from './spells';
import { TILE_CHARS, tileSolid } from './tiles';
import {
  TILE,
  type Dir,
  type DuelDef,
  type Ev,
  type MapDef,
  type ObjDef,
  type TargetDef,
  type TileKind,
  type TunerDef,
  type Voice,
} from './types';

export type Difficulty = 'easy' | 'normal' | 'master';

/** Uložený stav hry (JSON). */
export interface SaveState {
  map: string;
  x: number;
  y: number;
  dir: Dir;
  flags: string[];
  learned: SpellId[];
  /** Stavy cieľov: `mapa:id` → stav. */
  objs: Record<string, string>;
  difficulty: Difficulty;
  name: string;
  /** Odohraný čas (s). */
  time: number;
}

export interface PlacedObj {
  def: ObjDef;
  /** Dlaždica, kde objekt stojí. */
  tx: number;
  ty: number;
}

export interface ParsedMap {
  def: MapDef;
  w: number;
  h: number;
  tiles: TileKind[][];
  objs: PlacedObj[];
}

/** Rozloží mapu na dlaždice a objekty. Neznámy znak = chyba. */
export function parseMap(def: MapDef): ParsedMap {
  const h = def.rows.length;
  const w = def.rows[0]?.length ?? 0;
  const byCh = new Map(def.objects.map((o) => [o.ch, o]));
  const tiles: TileKind[][] = [];
  const objs: PlacedObj[] = [];
  def.rows.forEach((row, y) => {
    if (row.length !== w)
      throw new Error(`${def.id}: riadok ${y} má dĺžku ${row.length}, nie ${w}`);
    const line: TileKind[] = [];
    [...row].forEach((ch, x) => {
      const kind = TILE_CHARS[ch];
      if (kind) {
        line.push(kind);
        return;
      }
      const obj = byCh.get(ch);
      if (!obj) throw new Error(`${def.id}: neznámy znak „${ch}“ na ${x},${y}`);
      line.push(obj.under ?? defaultUnder(obj));
      objs.push({ def: obj, tx: x, ty: y });
    });
    tiles.push(line);
  });
  return { def, w, h, tiles, objs };
}

function defaultUnder(obj: ObjDef): TileKind {
  if (obj.kind === 'exit') return 'path';
  return 'grass';
}

/** Vstup pohybu: -1…1 v osiach. */
export interface MoveInput {
  dx: number;
  dy: number;
}

/** Čo práve prebieha s hudbou. */
export type Performance =
  | {
      kind: 'sing';
      who: string;
      voice: Voice;
      notes: Note[];
      t: number;
      next: number;
      then: 'learn' | 'answer' | 'none' | 'echoBack';
    }
  | { kind: 'answer'; who: string; expected: Note[]; got: Note[]; wait: number }
  | { kind: 'compose'; who: string; got: Note[]; idle: number };

/** Rýchlosť chôdze (px/s). */
export const WALK_SPEED = 64;
/** Odstup medzi tónmi spevu (s). */
export const SING_STEP = 0.5;
/** Dosah kúziel (dlaždice). */
export const CAST_RANGE = 3.5;
/** Ako ďaleko môže hráčka odísť, kým rozladená postava prestane čakať (dlaždice). */
const ANSWER_LEAVE = 3.2;
/** Po koľkých sekundách ticha sa zabudnú zahraté tóny. */
const BUFFER_IDLE = 2.2;
/** Ticho, ktorým sa ukončí vlastná melódia (s). */
export const COMPOSE_IDLE = 2.0;

/** Polovičná šírka a výška tela hráčky pri zrážkach (px). */
const HIT_W = 5;
const HIT_H = 5;

const DIRS: Record<Dir, [number, number]> = {
  down: [0, 1],
  up: [0, -1],
  left: [-1, 0],
  right: [1, 0],
};

/** Deterministický generátor (mulberry32). */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashText(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Spevná melódia súboja: krátke kroky, bez troch rovnakých tónov za sebou. */
export function duelMelody(id: string, length: number): Note[] {
  const r = rng(hashText(id));
  const out: Note[] = [Math.floor(r() * 5) as Note];
  while (out.length < length) {
    const prev = out[out.length - 1]!;
    let n: number = prev;
    for (let tries = 0; tries < 20; tries++) {
      const step = Math.floor(r() * 7) - 3;
      n = Math.min(7, Math.max(0, prev + step));
      const two = out.length >= 2 && out[out.length - 2] === prev && n === prev;
      if (!two && !(n === prev && r() < 0.6)) break;
    }
    out.push(n as Note);
  }
  return out;
}

/** Stred dlaždice so znakom `ch` v mape (px). */
export function spawnPos(def: MapDef, ch: string): [number, number] {
  for (let y = 0; y < def.rows.length; y++) {
    const x = def.rows[y]!.indexOf(ch);
    if (x >= 0) return [x * TILE + TILE / 2, y * TILE + TILE / 2];
  }
  throw new Error(`${def.id}: chýba ${ch}`);
}

export function newSave(
  name: string,
  difficulty: Difficulty,
  start: string,
  spawnX: number,
  spawnY: number,
): SaveState {
  return {
    map: start,
    x: spawnX,
    y: spawnY,
    dir: 'down',
    flags: [],
    learned: [],
    objs: {},
    difficulty,
    name,
    time: 0,
  };
}

export class World {
  readonly maps: Record<string, ParsedMap>;
  map: ParsedMap;
  /** Stred chodidiel hráčky (px). */
  x = 0;
  y = 0;
  dir: Dir = 'down';
  moving = false;
  walkTime = 0;
  flags = new Set<string>();
  learned: SpellId[] = [];
  objs: Record<string, string> = {};
  difficulty: Difficulty = 'normal';
  name = '';
  time = 0;
  perf: Performance | null = null;
  /** Postup súbojov: id → kolo (0…). */
  duelRound: Record<string, number> = {};
  /** Posledné zahraté tóny (na kúzla). */
  buffer: Note[] = [];
  private idle = 0;
  private events: Ev[] = [];
  private lastTile = '';
  private blockedCooldown = 0;

  constructor(defs: MapDef[], save: SaveState) {
    this.maps = Object.fromEntries(defs.map((d) => [d.id, parseMap(d)]));
    this.map = this.maps[save.map] ?? Object.values(this.maps)[0]!;
    this.x = save.x;
    this.y = save.y;
    this.dir = save.dir;
    this.flags = new Set(save.flags);
    this.learned = save.learned.filter((s) => s in SPELLS);
    this.objs = { ...save.objs };
    this.difficulty = save.difficulty;
    this.name = save.name;
    this.time = save.time;
    this.lastTile = this.tileKey();
    this.enterText();
  }

  snapshot(): SaveState {
    return {
      map: this.map.def.id,
      x: Math.round(this.x),
      y: Math.round(this.y),
      dir: this.dir,
      flags: [...this.flags],
      learned: [...this.learned],
      objs: { ...this.objs },
      difficulty: this.difficulty,
      name: this.name,
      time: this.time,
    };
  }

  drain(): Ev[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  private emit(ev: Ev): void {
    this.events.push(ev);
  }

  private dialog(key: string, who?: string): void {
    this.emit(who ? { type: 'dialog', key, who } : { type: 'dialog', key });
  }

  // ---- stav objektov ----

  has(flags: readonly string[] | undefined): boolean {
    return !flags || flags.every((f) => this.flags.has(f));
  }

  visible(o: PlacedObj): boolean {
    const d = o.def;
    if (d.kind === 'spawn') return false;
    if (!this.has(d.when)) return false;
    if (d.gone?.some((f) => this.flags.has(f))) return false;
    return true;
  }

  stateOf(o: PlacedObj, map = this.map): string {
    if (o.def.kind !== 'target') return '';
    return this.objs[`${map.def.id}:${o.def.id}`] ?? o.def.start;
  }

  /** Pozícia objektu (dlaždice) vrátane posunu podľa stavu. */
  posOf(o: PlacedObj, map = this.map): [number, number] {
    if (o.def.kind !== 'target') return [o.tx, o.ty];
    const look = o.def.states[this.stateOf(o, map)];
    return [o.tx + (look?.dx ?? 0), o.ty + (look?.dy ?? 0)];
  }

  isTuned(id: string): boolean {
    return this.flags.has(`tuned:${id}`);
  }

  find(id: string): PlacedObj | undefined {
    return this.map.objs.find((o) => o.def.id === id);
  }

  // ---- priechodnosť ----

  /** Je dlaždica priechodná (dlaždica, plochy cieľov a pevné objekty)? */
  walkable(tx: number, ty: number, map = this.map): boolean {
    if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) return false;
    let solid = tileSolid(map.tiles[ty]![tx]!);
    for (const o of map.objs) {
      if (o.def.kind !== 'target' || !o.def.area) continue;
      const look = o.def.states[this.stateOf(o, map)];
      const [ax, ay, aw, ah] = o.def.area;
      if (look?.walk && tx >= ax && ty >= ay && tx < ax + aw && ty < ay + ah) solid = false;
    }
    if (solid) return false;
    for (const o of map.objs) {
      if (map === this.map && !this.visible(o)) continue;
      if (map !== this.map && o.def.kind === 'spawn') continue;
      const [ox, oy] = this.posOf(o, map);
      if (ox !== tx || oy !== ty) continue;
      if (this.objSolid(o, map)) return false;
    }
    return true;
  }

  objSolid(o: PlacedObj, map = this.map): boolean {
    const d = o.def;
    switch (d.kind) {
      case 'npc':
      case 'teacher':
      case 'tuner':
      case 'duel':
        return true;
      case 'target':
        return !!d.states[this.stateOf(o, map)]?.solid;
      default:
        return false;
    }
  }

  private freeAt(px: number, py: number): boolean {
    const x0 = Math.floor((px - HIT_W) / TILE);
    const x1 = Math.floor((px + HIT_W) / TILE);
    const y0 = Math.floor((py - HIT_H) / TILE);
    const y1 = Math.floor((py + HIT_H) / TILE);
    for (let ty = y0; ty <= y1; ty++)
      for (let tx = x0; tx <= x1; tx++) if (!this.walkable(tx, ty)) return false;
    return true;
  }

  private tileKey(): string {
    return `${Math.floor(this.x / TILE)},${Math.floor(this.y / TILE)}`;
  }

  // ---- hlavná slučka ----

  update(dt: number, input: MoveInput): void {
    this.time += dt;
    this.blockedCooldown = Math.max(0, this.blockedCooldown - dt);
    if (this.buffer.length) {
      this.idle += dt;
      if (this.idle > BUFFER_IDLE) this.buffer = [];
    }
    this.updatePerf(dt);

    const singing = this.perf?.kind === 'sing';
    let { dx, dy } = input;
    if (singing) dx = dy = 0;
    const len = Math.hypot(dx, dy);
    this.moving = len > 0.1;
    if (!this.moving) return;
    dx /= Math.max(1, len);
    dy /= Math.max(1, len);
    if (Math.abs(dx) > Math.abs(dy)) this.dir = dx > 0 ? 'right' : 'left';
    else this.dir = dy > 0 ? 'down' : 'up';
    this.walkTime += dt;
    const step = WALK_SPEED * dt;
    const nx = this.x + dx * step;
    if (this.freeAt(nx, this.y)) this.x = nx;
    else this.nudge(dx, 0, step);
    const ny = this.y + dy * step;
    if (this.freeAt(this.x, ny)) this.y = ny;
    else this.nudge(0, dy, step);

    if (this.perf && this.perf.kind !== 'sing') {
      const o = this.find(this.perf.who);
      if (o && this.distTo(o) > ANSWER_LEAVE * TILE) this.perf = null;
    }
    const key = this.tileKey();
    if (key !== this.lastTile) {
      const prev = this.lastTile;
      this.lastTile = key;
      this.checkExit(prev);
    }
  }

  /** Pri náraze do rohu jemne posunie bokom (ľahšie prejdenie dverami). */
  private nudge(dx: number, dy: number, step: number): void {
    for (const side of [1, -1]) {
      const sx = dy !== 0 ? side * 4 : 0;
      const sy = dx !== 0 ? side * 4 : 0;
      if (
        this.freeAt(this.x + sx + dx * step, this.y + sy + dy * step) &&
        this.freeAt(this.x + sx, this.y + sy)
      ) {
        this.x += Math.sign(sx) * step * 0.7;
        this.y += Math.sign(sy) * step * 0.7;
        return;
      }
    }
  }

  private checkExit(prevKey: string): void {
    const tx = Math.floor(this.x / TILE);
    const ty = Math.floor(this.y / TILE);
    const exit = this.map.objs.find(
      (o) => o.def.kind === 'exit' && o.tx === tx && o.ty === ty && this.visible(o),
    );
    if (!exit || exit.def.kind !== 'exit') return;
    if (!this.has(exit.def.need)) {
      const [px, py] = prevKey.split(',').map(Number) as [number, number];
      this.x = px * TILE + TILE / 2;
      this.y = py * TILE + TILE / 2;
      this.lastTile = prevKey;
      if (this.blockedCooldown <= 0 && exit.def.blocked) {
        this.emit({ type: 'blocked', key: exit.def.blocked });
        this.dialog(exit.def.blocked);
      }
      this.blockedCooldown = 1.2;
      return;
    }
    this.goTo(exit.def.to, exit.def.spawn);
  }

  /** Presun na inú mapu na miesto so znakom `spawn`. */
  goTo(mapId: string, spawn: string): void {
    const map = this.maps[mapId];
    if (!map) throw new Error(`Neznáma mapa ${mapId}`);
    const at = map.objs.find((o) => o.def.ch === spawn);
    if (!at) throw new Error(`${mapId}: chýba miesto ${spawn}`);
    this.map = map;
    this.x = at.tx * TILE + TILE / 2;
    this.y = at.ty * TILE + TILE / 2;
    this.perf = null;
    this.buffer = [];
    this.lastTile = this.tileKey();
    this.emit({ type: 'map', to: mapId });
    this.enterText();
  }

  private enterText(): void {
    const def = this.map.def;
    const flag = `entered:${def.id}`;
    if (this.flags.has(flag)) return;
    this.flags.add(flag);
    if (def.enter) this.dialog(def.enter);
  }

  distTo(o: PlacedObj): number {
    const [ox, oy] = this.posOf(o);
    return Math.hypot(ox * TILE + TILE / 2 - this.x, oy * TILE + TILE / 2 - this.y);
  }

  /** Vzdialenosť k plochám a objektu (px) — na dosah kúziel. */
  private reach(o: PlacedObj): number {
    let d = this.distTo(o);
    if (o.def.kind === 'target' && o.def.area) {
      const [ax, ay, aw, ah] = o.def.area;
      const cx = Math.max(ax * TILE, Math.min(this.x, (ax + aw) * TILE));
      const cy = Math.max(ay * TILE, Math.min(this.y, (ay + ah) * TILE));
      d = Math.min(d, Math.hypot(cx - this.x, cy - this.y));
    }
    return d;
  }

  private insideArea(o: PlacedObj): boolean {
    if (o.def.kind !== 'target' || !o.def.area) return false;
    const [ax, ay, aw, ah] = o.def.area;
    const tx = Math.floor(this.x / TILE);
    const ty = Math.floor(this.y / TILE);
    return tx >= ax && ty >= ay && tx < ax + aw && ty < ay + ah;
  }

  // ---- interakcia ----

  /** Objekt pred hráčkou, s ktorým sa dá hovoriť. */
  facing(): PlacedObj | null {
    const [fx, fy] = DIRS[this.dir];
    const px = this.x + fx * 12;
    const py = this.y - 4 + fy * 12;
    let best: PlacedObj | null = null;
    let bestD = 15;
    for (const o of this.map.objs) {
      if (!this.visible(o) || o.def.kind === 'exit') continue;
      const [ox, oy] = this.posOf(o);
      const d = Math.hypot(ox * TILE + TILE / 2 - px, oy * TILE + TILE / 2 - py);
      if (d < bestD) {
        best = o;
        bestD = d;
      }
    }
    return best;
  }

  interact(): void {
    if (this.perf?.kind === 'sing') return;
    const o = this.facing();
    if (!o) return;
    const d = o.def;
    switch (d.kind) {
      case 'npc': {
        const line = d.talk.find(
          (l) => this.has(l.if) && !l.unless?.some((f) => this.flags.has(f)),
        );
        if (!line) return;
        if (line.set) this.flags.add(line.set);
        this.dialog(line.say, d.id);
        return;
      }
      case 'teacher':
        if (!this.has(d.need)) {
          if (d.locked) this.dialog(d.locked, d.id);
          return;
        }
        this.sing(d.id, d.voice, [...SPELLS[d.spell].notes], 'learn');
        this.emit({ type: 'listen', id: d.id });
        return;
      case 'tuner':
        this.talkTuner(o, d);
        return;
      case 'duel':
        this.talkDuel(d);
        return;
      case 'target': {
        const key = d.talk?.[this.stateOf(o)];
        if (key) this.dialog(key, d.id);
        return;
      }
      default:
    }
  }

  private talkTuner(o: PlacedObj, d: TunerDef): void {
    if (this.isTuned(d.id)) {
      this.dialog(d.after, d.id);
      return;
    }
    if (!this.has(d.need)) {
      if (d.locked) this.dialog(d.locked, d.id);
      return;
    }
    const met = `met:${d.id}`;
    if (!this.flags.has(met)) {
      this.flags.add(met);
      this.dialog(d.intro, d.id);
    }
    void o;
    this.sing(d.id, d.voice, [...d.phrase], 'answer');
  }

  private talkDuel(d: DuelDef): void {
    if (this.flags.has(d.set)) {
      this.dialog(d.win, d.id);
      return;
    }
    const met = `met:${d.id}`;
    if (!this.flags.has(met)) {
      this.flags.add(met);
      this.dialog(d.intro, d.id);
    }
    const round = this.duelRound[d.id] ?? 0;
    if (round > d.to - d.from) {
      this.startCompose(d.id);
      return;
    }
    this.sing(d.id, d.voice, duelMelody(d.id, d.from + round), 'answer');
  }

  private startCompose(id: string): void {
    this.perf = { kind: 'compose', who: id, got: [], idle: 0 };
    this.emit({ type: 'composeStart', id });
  }

  private sing(
    who: string,
    voice: Voice,
    notes: Note[],
    then: 'learn' | 'answer' | 'none' | 'echoBack',
    delay = 0.25,
  ): void {
    this.perf = { kind: 'sing', who, voice, notes, t: -delay, next: 0, then };
    this.buffer = [];
  }

  private updatePerf(dt: number): void {
    const p = this.perf;
    if (!p) return;
    if (p.kind === 'sing') {
      p.t += dt;
      while (p.next < p.notes.length && p.t >= p.next * SING_STEP) {
        this.emit({ type: 'note', note: p.notes[p.next]!, who: p.who, voice: p.voice });
        p.next++;
      }
      if (p.t >= p.notes.length * SING_STEP + 0.15) this.finishSing(p);
      return;
    }
    if (p.kind === 'answer' && p.wait > 0) {
      p.wait -= dt;
      if (p.wait <= 0) {
        // Po chybe zaspieva frázu znova.
        const o = this.find(p.who);
        if (o && (o.def.kind === 'tuner' || o.def.kind === 'duel'))
          this.sing(p.who, o.def.voice, p.expected, 'answer');
      }
      return;
    }
    if (p.kind === 'compose' && p.got.length) {
      p.idle += dt;
      if (p.idle >= COMPOSE_IDLE) {
        if (p.got.length >= 4) this.finishCompose(p.who, p.got);
        else {
          p.got = [];
          p.idle = 0;
          this.dialog('sum.short');
        }
      }
    }
  }

  private finishSing(p: Extract<Performance, { kind: 'sing' }>): void {
    const o = this.find(p.who);
    this.perf = null;
    if (!o) return;
    if (p.then === 'learn' && o.def.kind === 'teacher') {
      const spell = o.def.spell;
      if (!this.learned.includes(spell)) {
        this.learned.push(spell);
        this.flags.add(`spell:${spell}`);
        this.emit({ type: 'learn', spell });
        this.dialog(o.def.learned, o.def.id);
      }
      return;
    }
    if (p.then === 'answer') {
      this.perf = { kind: 'answer', who: p.who, expected: p.notes, got: [], wait: 0 };
      this.emit({ type: 'answer', id: p.who, length: p.notes.length });
    }
  }

  private finishCompose(who: string, notes: Note[]): void {
    const o = this.find(who);
    this.perf = null;
    this.emit({ type: 'composed', id: who, notes: [...notes] });
    if (o?.def.kind === 'duel') {
      this.flags.add(o.def.set);
      this.flags.add('song');
      this.objs['song'] = notes.join('');
      this.emit({ type: 'duelWin', id: who });
      this.dialog(o.def.compose ?? o.def.win, who);
      this.emit({ type: 'ending' });
    }
  }

  // ---- hra na klavír ----

  playNote(note: Note): void {
    this.emit({ type: 'note', note, who: 'player' });
    const p = this.perf;
    if (p?.kind === 'sing') return;
    if (p?.kind === 'answer') {
      if (p.wait > 0) return;
      p.got.push(note);
      const i = p.got.length - 1;
      if (p.got[i] !== p.expected[i]) {
        p.wait = 1.1;
        p.got = [];
        this.emit({ type: 'miss', id: p.who });
        return;
      }
      if (p.got.length === p.expected.length && sameNotes(p.got, p.expected)) this.answered(p.who);
      return;
    }
    if (p?.kind === 'compose') {
      p.got.push(note);
      p.idle = 0;
      if (p.got.length >= 8) this.finishCompose(p.who, p.got);
      return;
    }
    this.buffer.push(note);
    if (this.buffer.length > 8) this.buffer.shift();
    this.idle = 0;
    const cast = matchCast(this.buffer, this.learned);
    if (cast) {
      this.buffer = [];
      this.cast(cast);
    }
  }

  private answered(who: string): void {
    const o = this.find(who);
    this.perf = null;
    if (!o) return;
    const d = o.def;
    if (d.kind === 'tuner') {
      this.flags.add(`tuned:${d.id}`);
      this.emit({ type: 'tuned', id: d.id });
      this.dialog(d.thanks, d.id);
      return;
    }
    if (d.kind === 'duel') {
      const round = (this.duelRound[d.id] ?? 0) + 1;
      this.duelRound[d.id] = round;
      if (round > d.to - d.from) {
        if (d.compose) {
          this.emit({ type: 'roundWin', id: d.id, round });
          this.startCompose(d.id);
          return;
        }
        this.flags.add(d.set);
        this.emit({ type: 'duelWin', id: d.id });
        this.dialog(d.win, d.id);
        return;
      }
      this.emit({ type: 'roundWin', id: d.id, round });
      // Ďalšie kolo: chvíľu ticho, potom dlhšia fráza.
      this.sing(d.id, d.voice, duelMelody(d.id, d.from + round), 'answer', 0.9);
    }
  }

  /** Zahrané kúzlo: najbližší cieľ v dosahu, ktorý naň reaguje. */
  cast(cast: Cast): void {
    if (cast.startsWith('~') && !this.flags.has('reverse')) {
      this.flags.add('reverse');
      this.emit({ type: 'reverseFound' });
    }
    let best: PlacedObj | null = null;
    let bestD = CAST_RANGE * TILE;
    for (const o of this.map.objs) {
      if (o.def.kind !== 'target' || !this.visible(o)) continue;
      const r = o.def.on[cast];
      if (!r) continue;
      const state = this.stateOf(o);
      if (state === r.to) continue;
      if (r.from && !r.from.includes(state)) continue;
      // Neroztopiť jazero pod nohami.
      if (this.insideArea(o) && !o.def.states[r.to]?.walk) continue;
      const d = this.reach(o);
      if (d <= bestD) {
        best = o;
        bestD = d;
      }
    }
    if (!best || best.def.kind !== 'target') {
      this.emit({ type: 'cast', cast, target: null });
      return;
    }
    const def: TargetDef = best.def;
    const r = def.on[cast]!;
    if (!this.has(r.need)) {
      this.emit({ type: 'cast', cast, target: null });
      if (r.locked) this.dialog(r.locked, def.id);
      return;
    }
    this.objs[`${this.map.def.id}:${def.id}`] = r.to;
    if (r.set) this.flags.add(r.set);
    this.emit({ type: 'cast', cast, target: def.id });
    this.emit({ type: 'state', id: def.id, state: r.to });
    if (r.say) this.dialog(r.say, def.id);
    // Hráčka nesmie ostať zaseknutá v objekte, ktorý sa práve stal pevným.
    if (!this.freeAt(this.x, this.y)) this.escape();
  }

  private escape(): void {
    for (let r = 1; r < 4; r++)
      for (const [dx, dy] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ] as const) {
        const nx = this.x + dx * r * TILE;
        const ny = this.y + dy * r * TILE;
        if (this.freeAt(nx, ny)) {
          this.x = nx;
          this.y = ny;
          return;
        }
      }
  }

  /** Farebnosť mapy 0–1 podľa naladených postáv, súbojov a rozsvietených svetiel. */
  colorOf(mapId = this.map.def.id): number {
    const map = this.maps[mapId];
    if (!map) return 1;
    if (map.def.colorful) return 1;
    if (this.flags.has('song')) return 1;
    let total = 0;
    let done = 0;
    for (const o of map.objs) {
      const d = o.def;
      if (d.kind === 'tuner') {
        total++;
        if (this.isTuned(d.id)) done++;
      } else if (d.kind === 'duel') {
        total += 2;
        if (this.flags.has(d.set)) done += 2;
      } else if (d.kind === 'target' && d.color) {
        total++;
        if (this.stateOf(o, map) === d.color) done++;
      }
    }
    return total ? done / total : 1;
  }

  /** Obrátené kúzlo hráčka už objavila? */
  knowsReverse(): boolean {
    return this.flags.has('reverse');
  }

  /** Tóny kúzla pre zápisník. */
  spellNotes(id: SpellId, reversed = false): Note[] {
    return castNotes(reversed ? `~${id}` : id);
  }
}
