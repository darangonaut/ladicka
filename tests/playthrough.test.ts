import { describe, expect, it } from 'vitest';
import { castNotes, type Cast } from '@/game/spells';
import { TILE } from '@/game/types';
import { CAST_RANGE, type PlacedObj, type World } from '@/game/world';
import { play, run, stand, worldAt } from './helpers';

/** Dlaždice dosiahnuteľné z pozície hráčky (BFS). */
function reachable(w: World): Set<string> {
  const start: [number, number] = [Math.floor(w.x / TILE), Math.floor(w.y / TILE)];
  const seen = new Set([start.join()]);
  const queue = [start];
  while (queue.length) {
    const [x, y] = queue.shift()!;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const k = `${x + dx},${y + dy}`;
      if (seen.has(k) || !w.walkable(x + dx, y + dy)) continue;
      seen.add(k);
      queue.push([x + dx, y + dy]);
    }
  }
  return seen;
}

/** Postaví hráčku na dosiahnuteľné miesto vedľa objektu, otočenú k nemu. */
function approach(w: World, o: PlacedObj, reach: Set<string>): boolean {
  const [ox, oy] = w.posOf(o);
  const sides = [
    [0, 1, 'up'],
    [0, -1, 'down'],
    [1, 0, 'left'],
    [-1, 0, 'right'],
  ] as const;
  for (const [dx, dy, dir] of sides) {
    if (reach.has(`${ox + dx},${oy + dy}`)) {
      stand(w, ox + dx, oy + dy, dir);
      return true;
    }
  }
  return false;
}

/** Dosiahnuteľné miesto v dosahu kúzla k cieľu. */
function castSpot(w: World, o: PlacedObj, reach: Set<string>): boolean {
  if (o.def.kind !== 'target') return false;
  const [ox, oy] = w.posOf(o);
  let best: [number, number] | null = null;
  let bestD = Infinity;
  for (const k of reach) {
    const [x, y] = k.split(',').map(Number) as [number, number];
    let d = Math.hypot(x - ox, y - oy);
    if (o.def.area) {
      const [ax, ay, aw, ah] = o.def.area;
      const cx = Math.max(ax, Math.min(x, ax + aw - 1));
      const cy = Math.max(ay, Math.min(y, ay + ah - 1));
      d = Math.min(d, Math.hypot(x - cx, y - cy));
    }
    if (d < bestD) {
      bestD = d;
      best = [x, y];
    }
  }
  if (!best || bestD > CAST_RANGE - 1) return false;
  stand(w, best[0], best[1]);
  return true;
}

/** Hltavý hráč: rozpráva sa, učí, ladí, bojuje a kúzli, kým sa dá postúpiť. */
function autoplay(w: World): string[] {
  const log: string[] = [];
  const tried = new Set<string>();
  for (let guard = 0; guard < 400; guard++) {
    if (w.flags.has('song')) return log;
    const reach = reachable(w);
    let progressed = false;
    for (const o of w.map.objs) {
      if (!w.visible(o)) continue;
      const d = o.def;
      const key = `${w.map.def.id}:${d.id}`;
      if (d.kind === 'npc' || d.kind === 'teacher') {
        const before = w.flags.size + w.learned.length;
        if (!approach(w, o, reach)) continue;
        w.interact();
        run(w, 4);
        if (w.flags.size + w.learned.length > before) {
          log.push(`${key}`);
          progressed = true;
        }
      } else if (
        (d.kind === 'tuner' && !w.isTuned(d.id)) ||
        (d.kind === 'duel' && !w.flags.has(d.set))
      ) {
        if (!approach(w, o, reach)) continue;
        w.interact();
        for (let i = 0; i < 12 && w.visible(o); i++) {
          run(w, 6);
          const p = w.perf;
          if (p?.kind === 'answer') play(w, p.expected);
          else if (p?.kind === 'compose') {
            play(w, [0, 2, 4, 5, 7]);
            run(w, 3);
          } else if (d.kind === 'tuner' || w.flags.has(d.set)) break;
          else w.interact();
          if (d.kind === 'tuner' && w.isTuned(d.id)) break;
        }
        log.push(key);
        progressed = true;
      } else if (d.kind === 'target') {
        for (const cast of Object.keys(d.on) as Cast[]) {
          const spell = cast.replace('~', '');
          if (!w.learned.includes(spell as never)) continue;
          const state = w.stateOf(o);
          // Len do stavu, v ktorom objekt ešte nebol (diviaka nebudiť späť).
          const tk = `${key}:${d.on[cast]!.to}`;
          if (tried.has(tk) || d.on[cast]!.to === state || d.start === d.on[cast]!.to) continue;
          if (!castSpot(w, o, reach)) continue;
          play(w, castNotes(cast));
          if (w.stateOf(o) !== state) {
            tried.add(tk);
            log.push(`${key} ${cast}`);
            progressed = true;
          }
        }
      }
      if (progressed) break;
    }
    if (progressed) continue;
    // Prechod na ďalšiu mapu: najprv tú, kde sme ešte neboli.
    const exits = w.map.objs.filter(
      (o) => o.def.kind === 'exit' && reach.has(`${o.tx},${o.ty}`) && w.has(o.def.need),
    );
    exits.sort((a, b) => Number(visitedTo(w, a)) - Number(visitedTo(w, b)));
    const exit = exits[0];
    if (
      !exit ||
      exit.def.kind !== 'exit' ||
      tried.has(`exit:${w.map.def.id}:${exit.def.id}:${w.flags.size}`)
    )
      return log;
    tried.add(`exit:${w.map.def.id}:${exit.def.id}:${w.flags.size}`);
    log.push(`→ ${exit.def.to}`);
    w.goTo(exit.def.to, exit.def.spawn);
  }
  return log;
}

function visitedTo(w: World, o: PlacedObj): boolean {
  return o.def.kind === 'exit' && w.flags.has(`entered:${o.def.to}`);
}

describe('prejdenie hry', () => {
  it('hltavý hráč prejde celú hru od dielne až po Šumovu pieseň', () => {
    const w = worldAt('dilna');
    const log = autoplay(w);
    if (!w.flags.has('song')) console.log(log.join('\n'), w.map.def.id, w.x / 16, w.y / 16);
    expect(w.flags.has('song'), log.join('\n')).toBe(true);
    for (const id of ['mesto', 'les', 'jezero', 'jeskyne'])
      expect(w.flags.has(`entered:${id}`)).toBe(true);
    for (const m of Object.values(w.maps))
      for (const o of m.objs)
        if (o.def.kind === 'tuner') expect(w.isTuned(o.def.id), o.def.id).toBe(true);
    expect(w.learned.sort()).toEqual(['freeze', 'grow', 'light', 'open', 'wake']);
  });
});
