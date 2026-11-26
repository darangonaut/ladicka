import { describe, expect, it } from 'vitest';
import { MAPS } from '@/game/maps';
import { DIALOG, NAMES, pages } from '@/ui/texts';

/** Všetky kľúče textov, na ktoré sa odvolávajú mapy. */
function referencedKeys(): string[] {
  const keys: string[] = ['jeskyne.sum.compose', 'sum.short'];
  for (const m of MAPS) {
    if (m.enter) keys.push(m.enter);
    for (const o of m.objects) {
      switch (o.kind) {
        case 'npc':
          keys.push(...o.talk.map((l) => l.say));
          break;
        case 'teacher':
          keys.push(o.learned);
          if (o.locked) keys.push(o.locked);
          break;
        case 'tuner':
          keys.push(o.intro, o.thanks, o.after);
          break;
        case 'duel':
          keys.push(o.intro, o.win);
          if (o.compose) keys.push(o.compose);
          break;
        case 'target':
          keys.push(...Object.values(o.talk ?? {}));
          for (const r of Object.values(o.on)) {
            if (r?.say) keys.push(r.say);
            if (r?.locked) keys.push(r.locked);
          }
          break;
        case 'exit':
          if (o.blocked) keys.push(o.blocked);
          break;
        default:
      }
    }
  }
  return keys;
}

describe('texty', () => {
  it('každý text z máp existuje', () => {
    const missing = referencedKeys().filter((k) => !DIALOG[k]);
    expect(missing).toEqual([]);
  });

  it('postavy, ktoré hovoria, majú meno', () => {
    for (const m of MAPS)
      for (const o of m.objects)
        if (
          o.kind === 'tuner' ||
          o.kind === 'teacher' ||
          o.kind === 'duel' ||
          (o.kind === 'npc' && o.id !== 'sign')
        )
          expect(NAMES[o.id], `${m.id}:${o.id}`).toBeDefined();
  });

  it('rozprávač, hrdinka a meno sa doplnia', () => {
    const p = pages('dilna.box.learned', 'musicbox', 'Ema');
    expect(p[1]!.narrator).toBe(true);
    expect(p[1]!.text).toContain('Ema se naučila');
    expect(p[1]!.who).toBeNull();
  });
});
