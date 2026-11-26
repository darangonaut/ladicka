import { describe, expect, it } from 'vitest';
import { MAPS } from '@/game/maps';
import { midiToNote, NOTE_NAMES } from '@/game/notes';
import { castNotes, matchCast, SPELL_ORDER, SPELLS } from '@/game/spells';
import { duelMelody, parseMap } from '@/game/world';
import { answer, obj, play, run, stand, standBy, worldAt } from './helpers';

describe('tóny', () => {
  it('MIDI: biele klávesy každej oktávy, vysoké C od C5', () => {
    expect(midiToNote(60)).toBe(0);
    expect(midiToNote(62)).toBe(1);
    expect(midiToNote(71)).toBe(6);
    expect(midiToNote(72)).toBe(7);
    expect(midiToNote(48)).toBe(0);
    expect(midiToNote(84)).toBe(7);
    expect(midiToNote(76)).toBe(2);
    expect(midiToNote(61)).toBeNull();
    expect(midiToNote(128)).toBeNull();
    expect(NOTE_NAMES[6]).toBe('H');
  });
});

describe('kúzla', () => {
  it('žiadne kúzlo nie je palindróm a všetky smery sú rôzne', () => {
    const all = SPELL_ORDER.flatMap((id) => [castNotes(id).join(), castNotes(`~${id}`).join()]);
    expect(new Set(all).size).toBe(all.length);
  });

  it('rozpozná kúzlo na konci zahraných tónov, aj odzadu, len ak je známe', () => {
    expect(matchCast([3, 0, 2, 4, 7], ['open'])).toBe('open');
    expect(matchCast([7, 4, 2, 0], ['open'])).toBe('~open');
    expect(matchCast([0, 2, 4, 7], ['wake'])).toBeNull();
    expect(matchCast([4, 2, 4], ['wake'])).toBeNull();
  });
});

describe('súboj', () => {
  it('melódia je deterministická, v rozsahu a každé kolo predlžuje to predošlé', () => {
    const a = duelMelody('echo', 7);
    expect(duelMelody('echo', 7)).toEqual(a);
    expect(duelMelody('echo', 4)).toEqual(a.slice(0, 4));
    expect(a.every((n) => n >= 0 && n <= 7)).toBe(true);
    for (let i = 2; i < a.length; i++) expect(a[i] === a[i - 1] && a[i] === a[i - 2]).toBe(false);
  });
});

describe('mapy', () => {
  it('všetky mapy sa dajú rozložiť, majú jedinečné znaky a id, a prechody vedú na existujúce miesta', () => {
    for (const def of MAPS) {
      const m = parseMap(def);
      expect(m.w).toBeGreaterThan(10);
      const chars = def.objects.map((o) => o.ch);
      expect(new Set(chars).size).toBe(chars.length);
      const ids = def.objects.map((o) => o.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const o of def.objects) {
        expect(
          m.objs.some((p) => p.def === o),
          `${def.id}: ${o.id} nie je v mape`,
        ).toBe(true);
        if (o.kind !== 'exit') continue;
        const target = MAPS.find((x) => x.id === o.to);
        expect(target, `${def.id}: ${o.to}`).toBeDefined();
        expect(target!.objects.some((x) => x.ch === o.spawn && x.kind === 'spawn')).toBe(true);
      }
    }
  });
});

describe('svet', () => {
  it('hráčka nechodí cez steny', () => {
    const w = worldAt('dilna');
    stand(w, 1, 2);
    run(w, 1, -1, 0);
    expect(w.x).toBeGreaterThanOrEqual(16 + 5);
  });

  it('dedko dá ladičku, skrinka naučí OTVOR a truhla sa ním otvorí', () => {
    const w = worldAt('dilna');
    standBy(w, 'grandpa');
    w.interact();
    expect(w.flags.has('ladicka')).toBe(true);
    standBy(w, 'musicbox');
    w.interact();
    expect(w.perf?.kind).toBe('sing');
    run(w, 3);
    expect(w.learned).toContain('open');
    const evs = w.drain();
    expect(evs.filter((e) => e.type === 'note')).toHaveLength(4);
    expect(evs.some((e) => e.type === 'learn')).toBe(true);
    standBy(w, 'chest');
    play(w, SPELLS.open.notes);
    expect(w.stateOf(w.find('chest')!)).toBe('open');
    expect(w.flags.has('sesit')).toBe(true);
  });

  it('kúzlo mimo dosahu nič neurobí', () => {
    const w = worldAt('dilna', ['ladicka'], { learned: ['open'] });
    stand(w, 15, 8);
    play(w, SPELLS.open.notes);
    expect(w.stateOf(w.find('chest')!)).toBe('closed');
    expect(w.drain().some((e) => e.type === 'cast' && e.target === null)).toBe(true);
  });

  it('rozladená postava: chyba = zaspieva znova, správna odpoveď = naladená', () => {
    const w = worldAt('mesto');
    standBy(w, 'baker');
    w.interact();
    run(w, 3);
    expect(w.perf?.kind).toBe('answer');
    play(w, [0, 2]);
    expect(w.drain().some((e) => e.type === 'miss')).toBe(true);
    run(w, 1.2);
    expect(w.perf?.kind).toBe('sing');
    answer(w);
    expect(w.isTuned('baker')).toBe(true);
    expect(w.colorOf()).toBeGreaterThan(0);
  });

  it('odchod od postavy zruší čakanie na odpoveď', () => {
    const w = worldAt('mesto');
    standBy(w, 'baker');
    w.interact();
    run(w, 3);
    expect(w.perf?.kind).toBe('answer');
    run(w, 2, 1, 0);
    expect(w.perf).toBeNull();
  });

  it('Ozvena sa ukáže po naladení mestečka a súboj má tri kolá', () => {
    const tuned = ['baker', 'postman', 'boy', 'bandmaster'].map((id) => `tuned:${id}`);
    const w = worldAt('mesto', tuned);
    const echo = w.find('echo')!;
    expect(w.visible(echo)).toBe(true);
    standBy(w, 'echo');
    w.interact();
    answer(w);
    expect(w.flags.has('duel:mesto')).toBe(false);
    answer(w);
    answer(w);
    expect(w.flags.has('duel:mesto')).toBe(true);
    expect(w.colorOf()).toBe(1);
    expect(w.visible(echo)).toBe(false);
  });

  it('Toník sa nezobudí, kým nezazvoní zvon', () => {
    const w = worldAt('mesto', [], { learned: ['wake'] });
    standBy(w, 'tonik');
    play(w, SPELLS.wake.notes);
    expect(w.flags.has('tonik')).toBe(false);
    expect(w.drain().some((e) => e.type === 'dialog' && e.key === 'mesto.tonik.sleeptalk')).toBe(
      true,
    );
    w.flags.add('duel:mesto');
    play(w, SPELLS.wake.notes);
    expect(w.flags.has('tonik')).toBe(true);
  });

  it('melódia odzadu: uspí diviaka a objaví sa raz', () => {
    const w = worldAt('les', [], { learned: ['wake', 'grow'] });
    standBy(w, 'boar');
    play(w, castNotes('~wake'));
    expect(w.stateOf(w.find('boar')!)).toBe('asleep');
    const evs = w.drain();
    expect(evs.filter((e) => e.type === 'reverseFound')).toHaveLength(1);
    expect(w.walkable(21, 10)).toBe(true);
  });

  it('liana sa stane mostom cez potok', () => {
    const w = worldAt('les', [], { learned: ['grow'] });
    expect(w.walkable(21, 12)).toBe(false);
    standBy(w, 'vine');
    play(w, SPELLS.grow.notes);
    expect(w.walkable(21, 12)).toBe(true);
    expect(w.walkable(21, 13)).toBe(true);
    expect(w.walkable(20, 12)).toBe(false);
  });

  it('jazero zamrzne a neroztopí sa pod nohami', () => {
    const w = worldAt('jezero', [], { learned: ['freeze'] });
    stand(w, 21, 15);
    play(w, SPELLS.freeze.notes);
    expect(w.walkable(21, 10)).toBe(true);
    stand(w, 21, 10);
    play(w, castNotes('~freeze'));
    expect(w.walkable(21, 10)).toBe(true);
  });

  it('Šum: po kolách si vypýta vlastnú melódiu, krátka nestačí', () => {
    const w = worldAt('jeskyne', ['door']);
    standBy(w, 'sum');
    w.interact();
    for (let i = 0; i < 4; i++) answer(w);
    expect(w.perf?.kind).toBe('compose');
    play(w, [0, 1]);
    run(w, 2.5);
    expect(w.perf?.kind).toBe('compose');
    play(w, [0, 4, 2, 7, 5]);
    run(w, 2.5);
    const evs = w.drain();
    expect(evs.some((e) => e.type === 'composed')).toBe(true);
    expect(evs.some((e) => e.type === 'ending')).toBe(true);
    expect(w.colorOf('mesto')).toBe(1);
  });

  it('uloženie a obnova sveta zachová stav', async () => {
    const { loadGame, writeGame } = await import('@/game/save');
    const mem = new Map<string, string>();
    const store = {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => void mem.set(k, v),
      removeItem: (k: string) => void mem.delete(k),
    };
    const w = worldAt('les', ['tuned:hare'], { learned: ['grow'] });
    w.objs['les:vine'] = 'grown';
    writeGame(store, w.snapshot());
    const back = loadGame(store)!;
    expect(back.map).toBe('les');
    expect(back.learned).toEqual(['grow']);
    expect(back.objs['les:vine']).toBe('grown');
    expect(back.flags).toContain('tuned:hare');
    expect(loadGame({ ...store, getItem: () => '{bad' })).toBeNull();
  });

  it('objekty v testoch existujú', () => {
    expect(obj('mesto', 'tonik').kind).toBe('target');
  });
});
