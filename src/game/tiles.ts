import type { TileKind } from './types';

/** Znaky dlaždíc v mapách. Ostatné znaky sú objekty (pozri `MapDef.objects`). */
export const TILE_CHARS: Record<string, TileKind> = {
  '.': 'grass',
  ',': 'flowers',
  ':': 'path',
  '~': 'water',
  T: 'tree',
  P: 'pine',
  t: 'bush',
  '#': 'wall',
  '^': 'roof',
  D: 'door',
  w: 'window',
  f: 'fence',
  '=': 'bridge',
  o: 'rock',
  _: 'floor',
  B: 'iwall',
  b: 'shelf',
  r: 'rug',
  s: 'sand',
  S: 'snow',
  i: 'ice',
  c: 'cave',
  C: 'cwall',
  x: 'void',
  '%': 'stone',
};

const SOLID = new Set<TileKind>([
  'water',
  'tree',
  'pine',
  'bush',
  'wall',
  'roof',
  'window',
  'fence',
  'rock',
  'iwall',
  'shelf',
  'cwall',
  'void',
]);

export function tileSolid(kind: TileKind): boolean {
  return SOLID.has(kind);
}
