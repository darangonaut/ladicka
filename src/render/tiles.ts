import type { TileKind } from '@/game/types';
import { TILE } from '@/game/types';
import type { ParsedMap } from '@/game/world';
import { hash2, Pix } from './pixels';

/**
 * Celá mapa sa nakreslí do jedného plátna (dve verzie kvôli vlnkám na vode).
 * Dlaždice sú procedurálne, so susedstvom (brehy, okraje striech, cestičky).
 */

const C = {
  grass: '#6cc24a',
  grass2: '#5cb041',
  grass3: '#82d05a',
  path: '#d9b77a',
  path2: '#c9a466',
  path3: '#e8cc94',
  water: '#3f8fd8',
  water2: '#5aa8ea',
  foam: '#cdeefa',
  trunk: '#6b4226',
  leaf: '#2f8a3e',
  leaf2: '#45a84a',
  leaf3: '#7cd068',
  pine: '#1f6b46',
  pine2: '#2f8a5a',
  wall: '#efe0bd',
  wall2: '#d4bf94',
  beam: '#8a5a34',
  window: '#7fc6ea',
  door: '#7a4a28',
  fence: '#a87a4a',
  rock: '#9aa0a8',
  rock2: '#6c727e',
  floor: '#b9875a',
  floor2: '#a3744a',
  iwall: '#7a5a8a',
  iwall2: '#5f4570',
  shelf: '#6b4226',
  rug: '#c0443e',
  rug2: '#e8b84a',
  sand: '#ecd8a0',
  sand2: '#dcc489',
  snow: '#eef4fa',
  snow2: '#d5e2ef',
  ice: '#bfe8f6',
  ice2: '#e6f8ff',
  cave: '#4a4256',
  cave2: '#3c3548',
  cwall: '#2a2434',
  cwall2: '#3a3248',
  stone: '#b8b2a8',
  stone2: '#9c968c',
} as const;

const ROOFS = ['#c8443c', '#3f6fc4', '#4a9a4a', '#a4508a'];

type Get = (dx: number, dy: number) => TileKind | null;

function ground(
  p: Pix,
  x0: number,
  y0: number,
  base: string,
  dots: string[],
  gx: number,
  gy: number,
  n = 6,
): void {
  p.rect(x0, y0, TILE, TILE, base);
  for (let i = 0; i < n; i++) {
    const r = hash2(gx * 31 + i, gy * 17 + i, 3);
    const x = Math.floor(hash2(gx, gy, i * 7 + 1) * TILE);
    const y = Math.floor(hash2(gx, gy, i * 7 + 2) * TILE);
    p.px(x0 + x, y0 + y, dots[Math.floor(r * dots.length)]!);
  }
}

function grassTuft(p: Pix, x: number, y: number, c: string): void {
  p.px(x, y, c);
  p.px(x + 2, y, c);
  p.px(x + 1, y - 1, c);
}

/** Kreslí jednu dlaždicu na pozíciu (gx, gy). */
function drawTile(p: Pix, kind: TileKind, gx: number, gy: number, get: Get, wave: number): void {
  const x0 = gx * TILE;
  const y0 = gy * TILE;
  const h = (s: number) => hash2(gx, gy, s);
  switch (kind) {
    case 'grass':
    case 'flowers':
    case 'tree':
    case 'bush':
    case 'fence': {
      ground(p, x0, y0, C.grass, [C.grass2, C.grass3], gx, gy, 5);
      if (h(9) < 0.35)
        grassTuft(p, x0 + 3 + Math.floor(h(10) * 9), y0 + 4 + Math.floor(h(11) * 9), C.grass2);
      if (kind === 'flowers') {
        const cols = ['#f5f0ff', '#f5d04a', '#f28fb0', '#9d6ad9'];
        for (let i = 0; i < 4; i++) {
          const fx = x0 + 2 + Math.floor(h(20 + i) * 12);
          const fy = y0 + 2 + Math.floor(h(30 + i) * 12);
          const c = cols[Math.floor(h(40 + i) * cols.length)]!;
          p.px(fx, fy, c);
          p.px(fx - 1, fy, c);
          p.px(fx + 1, fy, c);
          p.px(fx, fy - 1, c);
          p.px(fx, fy + 1, c);
          p.px(fx, fy, '#f5d04a');
        }
      }
      if (kind === 'tree') drawTree(p, x0, y0, h(1));
      if (kind === 'bush') drawBush(p, x0, y0);
      if (kind === 'fence') drawFence(p, x0, y0, get);
      break;
    }
    case 'pine': {
      const snowy =
        get(0, 1) === 'snow' ||
        get(0, -1) === 'snow' ||
        get(1, 0) === 'snow' ||
        get(-1, 0) === 'snow';
      const sandy = ['sand', 'snow', 'rock'].includes(String(get(0, 1)));
      if (snowy || sandy) ground(p, x0, y0, C.snow, [C.snow2], gx, gy, 4);
      else ground(p, x0, y0, C.grass, [C.grass2, C.grass3], gx, gy, 5);
      drawPine(p, x0, y0, snowy);
      break;
    }
    case 'path':
      ground(p, x0, y0, C.path, [C.path2, C.path3], gx, gy, 7);
      edges(p, x0, y0, get, (k) => k === 'grass' || k === 'flowers', C.grass2);
      break;
    case 'stone': {
      p.rect(x0, y0, TILE, TILE, C.stone);
      for (let y = 0; y < TILE; y += 4) {
        const off = (y / 4) % 2 ? 2 : 0;
        p.rect(x0, y0 + y, TILE, 1, C.stone2);
        for (let x = off; x < TILE; x += 5) p.rect(x0 + x, y0 + y, 1, 4, C.stone2);
      }
      break;
    }
    case 'water': {
      p.rect(x0, y0, TILE, TILE, C.water);
      for (let i = 0; i < 3; i++) {
        const wx = (Math.floor(h(50 + i) * 12) + wave * 2) % 13;
        const wy = Math.floor(h(60 + i) * 14);
        p.rect(x0 + wx, y0 + wy, 3, 1, C.water2);
      }
      const land = (k: TileKind | null) =>
        k !== null && k !== 'water' && k !== 'bridge' && k !== 'ice';
      if (land(get(0, -1))) p.rect(x0, y0, TILE, 2, C.foam);
      if (land(get(0, 1))) p.rect(x0, y0 + TILE - 1, TILE, 1, C.foam);
      if (land(get(-1, 0))) p.rect(x0, y0, 1, TILE, C.foam);
      if (land(get(1, 0))) p.rect(x0 + TILE - 1, y0, 1, TILE, C.foam);
      break;
    }
    case 'bridge':
      p.rect(x0, y0, TILE, TILE, C.water);
      for (let y = 1; y < TILE; y += 3) p.rect(x0 + 1, y0 + y, TILE - 2, 2, C.floor);
      p.rect(x0, y0, 1, TILE, C.beam);
      p.rect(x0 + TILE - 1, y0, 1, TILE, C.beam);
      break;
    case 'wall':
    case 'window':
    case 'door': {
      p.rect(x0, y0, TILE, TILE, C.wall);
      for (let y = 3; y < TILE; y += 4) p.rect(x0, y0 + y, TILE, 1, C.wall2);
      p.rect(x0, y0, 1, TILE, C.beam);
      if (get(1, 0) !== 'wall' && get(1, 0) !== 'window' && get(1, 0) !== 'door')
        p.rect(x0 + TILE - 1, y0, 1, TILE, C.beam);
      if (kind === 'window') {
        p.rect(x0 + 3, y0 + 3, 10, 9, C.beam);
        p.rect(x0 + 4, y0 + 4, 8, 7, C.window);
        p.rect(x0 + 8, y0 + 4, 1, 7, C.beam);
        p.rect(x0 + 4, y0 + 7, 8, 1, C.beam);
        p.rect(x0 + 5, y0 + 5, 2, 1, '#d8f3ff');
      }
      if (kind === 'door') {
        p.rect(x0 + 3, y0 + 2, 10, 14, C.beam);
        p.rect(x0 + 4, y0 + 3, 8, 13, C.door);
        p.rect(x0 + 8, y0 + 3, 1, 13, C.beam);
        p.px(x0 + 10, y0 + 9, '#f5d04a');
      }
      break;
    }
    case 'roof': {
      // Farba strechy podľa domu (ľavý horný roh súvislej strechy).
      let lx = 0;
      while (get(lx - 1, 0) === 'roof') lx--;
      let ty = 0;
      while (get(lx, ty - 1) === 'roof') ty--;
      const roof = ROOFS[Math.floor(hash2(gx + lx, gy + ty, 5) * ROOFS.length)]!;
      const dark = shadeHex(roof, -0.25);
      p.rect(x0, y0, TILE, TILE, roof);
      for (let y = 2; y < TILE; y += 4) {
        p.rect(x0, y0 + y, TILE, 1, dark);
        const off = (y / 4) % 2 ? 0 : 3;
        for (let x = off; x < TILE; x += 6) p.px(x0 + x, y0 + y - 1, dark);
      }
      if (get(0, -1) !== 'roof') p.rect(x0, y0, TILE, 2, shadeHex(roof, 0.25));
      if (get(-1, 0) !== 'roof') p.rect(x0, y0, 1, TILE, dark);
      if (get(1, 0) !== 'roof') p.rect(x0 + TILE - 1, y0, 1, TILE, dark);
      if (get(0, 1) !== 'roof') p.rect(x0, y0 + TILE - 2, TILE, 2, dark);
      break;
    }
    case 'rock':
      if (get(0, 1) === 'snow' || get(0, -1) === 'snow' || get(0, 1) === 'sand')
        ground(p, x0, y0, C.snow, [C.snow2], gx, gy, 3);
      else ground(p, x0, y0, C.grass, [C.grass2], gx, gy, 3);
      p.rect(x0 + 1, y0 + 3, 14, 12, C.rock2);
      p.rect(x0 + 2, y0 + 2, 12, 11, C.rock);
      p.rect(x0 + 3, y0 + 3, 4, 2, '#c4c9d0');
      p.px(x0 + 9, y0 + 8, C.rock2);
      p.px(x0 + 10, y0 + 9, C.rock2);
      break;
    case 'floor':
      p.rect(x0, y0, TILE, TILE, C.floor);
      for (let y = 0; y < TILE; y += 4) p.rect(x0, y0 + y, TILE, 1, C.floor2);
      p.px(x0 + Math.floor(h(1) * 16), y0 + 2, C.floor2);
      break;
    case 'rug':
      p.rect(x0, y0, TILE, TILE, C.rug);
      p.rect(x0 + 2, y0 + 2, 12, 12, C.rug2);
      p.rect(x0 + 4, y0 + 4, 8, 8, C.rug);
      break;
    case 'iwall':
      p.rect(x0, y0, TILE, TILE, C.iwall);
      for (let x = 2; x < TILE; x += 4) p.rect(x0 + x, y0, 1, TILE, C.iwall2);
      p.rect(x0, y0 + TILE - 3, TILE, 3, C.beam);
      break;
    case 'shelf':
      p.rect(x0, y0, TILE, TILE, C.iwall);
      p.rect(x0 + 1, y0 + 1, 14, 14, C.shelf);
      p.rect(x0 + 2, y0 + 7, 12, 1, '#4a2a18');
      for (let i = 0; i < 5; i++) {
        const cols = ['#d9433b', '#4d7fdb', '#f5d04a', '#5bb84f', '#f6f2e6'];
        p.rect(
          x0 + 2 + i * 2 + (i > 2 ? 1 : 0),
          y0 + 2 + Math.floor(h(i) * 2),
          2,
          5,
          cols[Math.floor(h(i + 9) * 5)]!,
        );
        p.rect(
          x0 + 2 + i * 2,
          y0 + 9 + Math.floor(h(i + 3) * 2),
          2,
          5,
          cols[Math.floor(h(i + 19) * 5)]!,
        );
      }
      break;
    case 'sand':
      ground(p, x0, y0, C.sand, [C.sand2], gx, gy, 6);
      break;
    case 'snow':
      ground(p, x0, y0, C.snow, [C.snow2], gx, gy, 5);
      break;
    case 'ice':
      p.rect(x0, y0, TILE, TILE, C.ice);
      p.rect(x0 + 2, y0 + 3, 5, 1, C.ice2);
      break;
    case 'cave':
      ground(p, x0, y0, C.cave, [C.cave2, '#56506a'], gx, gy, 6);
      break;
    case 'cwall':
      p.rect(x0, y0, TILE, TILE, C.cwall);
      if (get(0, 1) !== 'cwall' && get(0, 1) !== null) {
        p.rect(x0, y0 + 8, TILE, 8, C.cwall2);
        p.rect(x0, y0 + 8, TILE, 1, '#4c4260');
        p.px(x0 + Math.floor(h(2) * 14) + 1, y0 + 11, '#2a2434');
      }
      break;
    case 'void':
      p.rect(x0, y0, TILE, TILE, '#000000');
      break;
    default:
      p.rect(x0, y0, TILE, TILE, C.grass);
  }
}

function edges(
  p: Pix,
  x0: number,
  y0: number,
  get: Get,
  is: (k: TileKind) => boolean,
  c: string,
): void {
  const n = get(0, -1);
  const s = get(0, 1);
  const w = get(-1, 0);
  const e = get(1, 0);
  if (n && is(n)) p.rect(x0, y0, TILE, 1, c);
  if (s && is(s)) p.rect(x0, y0 + TILE - 1, TILE, 1, c);
  if (w && is(w)) p.rect(x0, y0, 1, TILE, c);
  if (e && is(e)) p.rect(x0 + TILE - 1, y0, 1, TILE, c);
}

function drawTree(p: Pix, x0: number, y0: number, r: number): void {
  p.rect(x0 + 6, y0 + 10, 4, 6, C.trunk);
  p.rect(x0 + 2, y0 + 14, 12, 2, 'rgba(0,0,0,0.18)');
  const blob = (cx: number, cy: number, rad: number, c: string) => {
    for (let y = -rad; y <= rad; y++)
      for (let x = -rad; x <= rad; x++)
        if (x * x + y * y <= rad * rad + 1) p.px(x0 + cx + x, y0 + cy + y, c);
  };
  blob(8, 6, 7, '#1d4f2a');
  blob(8, 6, 6, C.leaf);
  blob(6, 4, 3, C.leaf2);
  blob(10, 7, 2, C.leaf2);
  p.px(x0 + 5, y0 + 3, C.leaf3);
  p.px(x0 + 6, y0 + 2, C.leaf3);
  if (r < 0.25) {
    p.px(x0 + 10, y0 + 4, '#e8433f');
    p.px(x0 + 5, y0 + 8, '#e8433f');
  }
}

function drawPine(p: Pix, x0: number, y0: number, snowy: boolean): void {
  p.rect(x0 + 7, y0 + 12, 2, 4, C.trunk);
  for (let i = 0; i < 3; i++) {
    const top = y0 + 1 + i * 4;
    const half = 2 + i * 2;
    for (let y = 0; y < 5; y++) {
      const w = Math.min(half, Math.floor((y + 1) * (half / 4)) + 1);
      p.rect(x0 + 8 - w, top + y, w * 2, 1, y === 4 ? '#174a33' : C.pine);
      p.px(x0 + 8 - w, top + y, C.pine2);
    }
    if (snowy) p.rect(x0 + 7 - i, top, 2 + i * 2, 1, '#f4f8fc');
  }
}

function drawBush(p: Pix, x0: number, y0: number): void {
  for (let y = -5; y <= 5; y++)
    for (let x = -6; x <= 6; x++)
      if (x * x * 0.7 + y * y <= 25) p.px(x0 + 8 + x, y0 + 9 + y, y < -1 ? C.leaf2 : C.leaf);
  p.rect(x0 + 2, y0 + 14, 12, 1, '#1d4f2a');
  p.px(x0 + 6, y0 + 6, C.leaf3);
}

function drawFence(p: Pix, x0: number, y0: number, get: Get): void {
  const horiz = get(-1, 0) === 'fence' || get(1, 0) === 'fence';
  const vert = get(0, -1) === 'fence' || get(0, 1) === 'fence';
  if (horiz || !vert) {
    p.rect(x0, y0 + 6, TILE, 2, C.fence);
    p.rect(x0, y0 + 11, TILE, 2, C.fence);
    p.rect(x0 + 2, y0 + 4, 3, 11, '#c29560');
    p.rect(x0 + 11, y0 + 4, 3, 11, '#c29560');
  }
  if (vert) {
    p.rect(x0 + 6, y0, 4, TILE, '#c29560');
    p.rect(x0 + 6, y0, 1, TILE, C.fence);
  }
}

function shadeHex(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) =>
    Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt)));
  return `#${((f((n >> 16) & 255) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).padStart(6, '0')}`;
}

/** Nakreslí celú mapu do plátna (wave = fáza vlniek 0/1). */
export function drawMap(map: ParsedMap, wave: number): HTMLCanvasElement {
  const p = new Pix(map.w * TILE, map.h * TILE);
  for (let y = 0; y < map.h; y++)
    for (let x = 0; x < map.w; x++) {
      const get: Get = (dx, dy) => map.tiles[y + dy]?.[x + dx] ?? null;
      drawTile(p, map.tiles[y]![x]!, x, y, get, wave);
    }
  return p.canvas;
}

/** Dlaždica priechodnej plochy (most z liany alebo ľad na vode). */
export function drawAreaTile(look: 'vine' | 'ice', tx: number, ty: number): HTMLCanvasElement {
  const p = new Pix(TILE, TILE);
  if (look === 'vine') {
    for (let y = 0; y < TILE; y += 3) {
      p.rect(1, y, 14, 2, '#4a9a3e');
      p.rect(2, y, 3, 1, '#7cd068');
    }
    p.rect(0, 0, 2, TILE, '#2f6a2a');
    p.rect(14, 0, 2, TILE, '#2f6a2a');
    p.px(4, 5, '#f28fb0');
    p.px(11, 11, '#f5f0ff');
  } else {
    p.rect(0, 0, TILE, TILE, C.ice);
    const h = (s: number) => hash2(tx, ty, s);
    p.rect(Math.floor(h(1) * 10), Math.floor(h(2) * 14), 5, 1, C.ice2);
    p.rect(Math.floor(h(3) * 10), Math.floor(h(4) * 14), 3, 1, '#9fd4ea');
    if (h(5) < 0.3) p.px(Math.floor(h(6) * 15), Math.floor(h(7) * 15), '#ffffff');
  }
  return p.canvas;
}
