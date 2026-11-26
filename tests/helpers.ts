import { MAPS, START_MAP } from '@/game/maps';
import type { Note } from '@/game/notes';
import { TILE, type ObjDef } from '@/game/types';
import { newSave, spawnPos, World, type SaveState } from '@/game/world';

/** Nový svet v danej mape, hráčka na mieste so znakom `ch` (alebo vedľa objektu). */
export function worldAt(
  map = START_MAP,
  flags: string[] = [],
  extra: Partial<SaveState> = {},
): World {
  const [x, y] = spawnPos(
    MAPS.find((m) => m.id === map)!,
    '@',
  );
  const save = { ...newSave('Test', 'normal', map, x, y), flags: [...flags], ...extra };
  const w = new World(MAPS, save);
  w.drain();
  return w;
}

/** Postaví hráčku na dlaždicu a otočí ju daným smerom. */
export function stand(w: World, tx: number, ty: number, dir: World['dir'] = 'down'): void {
  w.x = tx * TILE + TILE / 2;
  w.y = ty * TILE + TILE / 2;
  w.dir = dir;
}

/** Postaví hráčku vedľa objektu (voľné miesto) otočenú k nemu. */
export function standBy(w: World, id: string): void {
  const o = w.find(id);
  if (!o) throw new Error(`chýba ${id}`);
  const [ox, oy] = w.posOf(o);
  const sides = [
    [0, 1, 'up'],
    [0, -1, 'down'],
    [1, 0, 'left'],
    [-1, 0, 'right'],
  ] as const;
  for (const [dx, dy, dir] of sides) {
    if (w.walkable(ox + dx, oy + dy)) {
      stand(w, ox + dx, oy + dy, dir);
      return;
    }
  }
  throw new Error(`k ${id} sa nedá postaviť`);
}

/** Simuluje čas (krokmi po 1/60 s). */
export function run(w: World, seconds: number, dx = 0, dy = 0): void {
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i++) w.update(1 / 60, { dx, dy });
}

export function play(w: World, notes: readonly Note[]): void {
  for (const n of notes) w.playNote(n);
}

/** Počká, kým postava dospieva, a potom zahrá odpoveď. */
export function answer(w: World, notes?: readonly Note[]): void {
  run(w, 6);
  const p = w.perf;
  if (!p || p.kind !== 'answer') throw new Error('nečaká sa odpoveď');
  play(w, notes ?? p.expected);
}

export function obj(mapId: string, id: string): ObjDef {
  const def = MAPS.find((m) => m.id === mapId)!.objects.find((o) => o.id === id);
  if (!def) throw new Error(`${mapId}: chýba ${id}`);
  return def;
}
