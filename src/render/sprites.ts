import type { Dir, SpriteId } from '@/game/types';
import { PAL, Pix } from './pixels';

/**
 * Pixel art postáv a predmetov 16×16 (štýl starých akčných adventúr zhora).
 * Ľudia sa skladajú procedurálne, zvieratá a predmety sú ASCII masky.
 */

interface HumanLook {
  skin: string;
  hair: string;
  hairStyle: 'short' | 'long' | 'bun' | 'pony' | 'bald' | 'pigtails';
  shirt: string;
  pants: string;
  shoes?: string;
  hat?: string;
  hatStyle?: 'cap' | 'chef' | 'tall' | 'helmet' | 'top' | 'rain';
  apron?: string;
  beard?: string;
  skirt?: boolean;
  bag?: string;
  glasses?: boolean;
}

const SKIN = '#f3c49e';
const DARK = '#2a2236';

const LOOKS: Partial<Record<SpriteId, HumanLook>> = {
  grandpa: {
    skin: SKIN,
    hair: '#e9e6df',
    hairStyle: 'bald',
    shirt: '#7a5236',
    pants: '#4b4458',
    beard: '#ece9e2',
    glasses: true,
  },
  baker: {
    skin: SKIN,
    hair: '#7a4a2a',
    hairStyle: 'bun',
    shirt: '#f2efe6',
    pants: '#5a4a60',
    apron: '#e0574a',
    hat: '#ffffff',
    hatStyle: 'chef',
    skirt: true,
  },
  postman: {
    skin: '#e8b48c',
    hair: '#3b2a20',
    hairStyle: 'short',
    shirt: '#3e6fc4',
    pants: '#2c3d6e',
    hat: '#2f57a8',
    hatStyle: 'cap',
    bag: '#9b6a3c',
  },
  boy: { skin: SKIN, hair: '#f0c84a', hairStyle: 'short', shirt: '#57b45a', pants: '#3f63b0' },
  bandmaster: {
    skin: '#eab08a',
    hair: '#2a2028',
    hairStyle: 'short',
    shirt: '#d23a3a',
    pants: '#2b2440',
    hat: '#1f1a2c',
    hatStyle: 'tall',
    beard: '#3a2a22',
  },
  girl2: {
    skin: SKIN,
    hair: '#e0732e',
    hairStyle: 'pigtails',
    shirt: '#f08cae',
    pants: '#f08cae',
    skirt: true,
  },
  guard: {
    skin: '#e8b48c',
    hair: '#5a3a24',
    hairStyle: 'short',
    shirt: '#3f7a46',
    pants: '#3a3a4a',
    hat: '#a6adb8',
    hatStyle: 'helmet',
  },
  mayor: {
    skin: '#f0bc96',
    hair: '#8a8a8a',
    hairStyle: 'short',
    shirt: '#7a4cb8',
    pants: '#2c2440',
    hat: '#1d1828',
    hatStyle: 'top',
    beard: '#9a9a9a',
  },
  fisher: {
    skin: '#e3a985',
    hair: '#8a5a34',
    hairStyle: 'short',
    shirt: '#f2c33a',
    pants: '#3d5a8a',
    hat: '#f2c33a',
    hatStyle: 'rain',
    beard: '#8a5a34',
  },
};

/** Hrdinka: gaštanové vlasy s chvostom, tyrkysové šaty. */
export const HERO_LOOK: HumanLook = {
  skin: SKIN,
  hair: '#8c3f22',
  hairStyle: 'pony',
  shirt: '#2fb3a8',
  pants: '#2fb3a8',
  shoes: '#6a3a2a',
  skirt: true,
};

/** Nakreslí človeka (16×16) v danom smere a kroku (0/1). */
export function drawHuman(look: HumanLook, dir: Dir, frame: number): Pix {
  const p = new Pix(16, 16);
  const side = dir === 'left' || dir === 'right';
  const back = dir === 'up';
  const shoes = look.shoes ?? DARK;
  // Nohy (krok striedavo).
  const lift = frame === 1 ? 1 : 0;
  if (side) {
    p.rect(6, 13, 2, 2 - lift, look.pants);
    p.rect(8, 13, 2, 2 - (1 - lift), look.pants);
    p.rect(6, 15 - lift, 2, 1, shoes);
    p.rect(8, 15 - (1 - lift), 2, 1, shoes);
  } else {
    p.rect(5, 13, 2, 2 - lift, look.pants);
    p.rect(9, 13, 2, 2 - (1 - lift), look.pants);
    p.rect(5, 15 - lift, 2, 1, shoes);
    p.rect(9, 15 - (1 - lift), 2, 1, shoes);
  }
  // Telo.
  const bx = side ? 5 : 4;
  const bw = side ? 6 : 8;
  p.rect(bx, 8, bw, 5, look.shirt);
  if (look.skirt)
    p.rect(
      bx - 1,
      11,
      bw + 2,
      2,
      look.pants === look.shirt ? shade(look.shirt, -0.12) : look.pants,
    );
  if (look.apron && !back) p.rect(bx + 1, 9, bw - 2, 4, look.apron);
  if (look.bag) {
    if (side) p.rect(dir === 'left' ? 9 : 4, 10, 3, 3, look.bag);
    else p.rect(back ? 4 : 10, 10, 2, 3, look.bag);
  }
  // Ruky.
  if (side) {
    const ax = 7 + (frame === 1 ? 1 : -1) * (dir === 'left' ? -1 : 1);
    p.rect(ax, 9, 2, 3, shade(look.shirt, -0.15));
    p.rect(ax, 12, 2, 1, look.skin);
  } else {
    p.rect(3, 9, 1, 3, shade(look.shirt, -0.15));
    p.rect(12, 9, 1, 3, shade(look.shirt, -0.15));
    p.px(3, 12, look.skin);
    p.px(12, 12, look.skin);
  }
  // Hlava.
  p.rect(4, 2, 8, 6, look.skin);
  // Vlasy.
  const h = look.hair;
  if (look.hairStyle !== 'bald') {
    p.rect(4, 1, 8, 2, h);
    if (back) p.rect(4, 1, 8, 6, h);
    if (side) {
      const bxh = dir === 'left' ? 9 : 4;
      p.rect(bxh, 2, 3, 4, h);
    } else if (!back) {
      p.px(4, 3, h);
      p.px(11, 3, h);
    }
  } else {
    p.rect(4, 3, 1, 3, h);
    p.rect(11, 3, 1, 3, h);
    if (back) p.rect(4, 2, 8, 5, look.skin);
  }
  switch (look.hairStyle) {
    case 'long':
      p.rect(3, 3, 1, 7, h);
      p.rect(12, 3, 1, 7, h);
      break;
    case 'bun':
      p.rect(6, 0, 4, 1, h);
      break;
    case 'pony':
      if (side) p.rect(dir === 'left' ? 12 : 2, 3, 2, 5, h);
      else if (back) p.rect(7, 7, 2, 4, h);
      else {
        p.rect(3, 3, 1, 5, h);
        p.rect(12, 3, 1, 5, h);
      }
      p.px(side ? (dir === 'left' ? 12 : 3) : 11, 2, '#f2d14b');
      break;
    case 'pigtails':
      p.rect(2, 3, 2, 4, h);
      p.rect(12, 3, 2, 4, h);
      break;
    default:
  }
  // Tvár.
  if (!back) {
    if (side) {
      const ex = dir === 'left' ? 5 : 10;
      p.px(ex, 4, DARK);
      p.px(dir === 'left' ? 4 : 11, 5, shade(look.skin, -0.1));
    } else {
      p.px(6, 4, DARK);
      p.px(9, 4, DARK);
      p.px(5, 6, '#f29aa0');
      p.px(10, 6, '#f29aa0');
      if (look.glasses) {
        p.rect(5, 4, 2, 1, '#cfd8e8');
        p.rect(9, 4, 2, 1, '#cfd8e8');
        p.px(6, 4, DARK);
        p.px(9, 4, DARK);
      }
    }
    if (look.beard) {
      if (side) p.rect(dir === 'left' ? 4 : 8, 6, 4, 2, look.beard);
      else p.rect(5, 6, 6, 2, look.beard);
    }
  }
  // Pokrývky hlavy.
  const hat = look.hat;
  if (hat)
    switch (look.hatStyle) {
      case 'cap':
        p.rect(4, 0, 8, 2, hat);
        if (!back)
          p.rect(side ? (dir === 'left' ? 2 : 10) : 4, 2, side ? 4 : 8, 1, shade(hat, -0.2));
        break;
      case 'chef':
        p.rect(5, -1 + 0, 6, 2, hat);
        p.rect(4, 1, 8, 1, hat);
        break;
      case 'tall':
        p.rect(5, 0, 6, 2, hat);
        p.rect(4, 2, 8, 1, hat);
        p.px(7, 0, '#f5d04a');
        break;
      case 'helmet':
        p.rect(4, 0, 8, 3, hat);
        p.px(7, 0, '#dfe4ea');
        break;
      case 'top':
        p.rect(5, 0, 6, 2, hat);
        p.rect(3, 2, 10, 1, hat);
        break;
      case 'rain':
        p.rect(4, 0, 8, 2, hat);
        p.rect(3, 2, 10, 1, shade(hat, -0.15));
        break;
      default:
    }
  p.outline();
  return p;
}

/** Hrdinka s ladičkou v ruke. */
export function drawHero(dir: Dir, frame: number, playing: boolean): Pix {
  const p = drawHuman(HERO_LOOK, dir, frame);
  if (playing && dir !== 'up') {
    // Ladička zdvihnutá: strieborná vidlička.
    const x = dir === 'left' ? 2 : dir === 'right' ? 12 : 13;
    p.rect(x, 6, 1, 4, '#d8dde6');
    p.px(x - 1, 5, '#eef2f7');
    p.px(x + 1, 5, '#eef2f7');
    p.px(x - 1, 4, '#eef2f7');
    p.px(x + 1, 4, '#eef2f7');
  }
  return p;
}

export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) =>
    Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt)));
  const r = f((n >> 16) & 255);
  const g = f((n >> 8) & 255);
  const b = f(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

const ART: Partial<Record<SpriteId, string[]>> = {
  rooster: [
    '......rr........',
    '.....rrrr.......',
    '....wwwww.......',
    '...owkwww.......',
    '..yy.wwww....rr.',
    '.....rwwww..rGG.',
    '......wwwwwwGGg.',
    '......wwwwwwwGg.',
    '.......wwwwwwg..',
    '........wwwww...',
    '.........y..y...',
    '........yy.yy...',
  ],
  owl: [
    '...b........b...',
    '...bb......bb...',
    '...bnnnnnnnnb...',
    '..bnwwnnnnwwnb..',
    '..bwkywnnwykwb..',
    '..bnwwnyynwwnb..',
    '..bnnnnyynnnnb..',
    '..bnfnfnnfnfnb..',
    '..bnnfnfnfnnnb..',
    '...bnfnfnfnnb...',
    '...bbnnnnnnbb...',
    '....yy....yy....',
  ],
  boar: [
    '....BB....BB....',
    '...BbbBBBBbbB...',
    '..BbbbbbbbbbbBB.',
    '.wBkbbbbbbbbbbB.',
    'pnnbbbbbbbbbbbB.',
    'pnnbbbbbbbbbbB..',
    '.wBbbbbbbbbbbB..',
    '..BBbBBBBBBbBB..',
    '...Bb.B..B.bB...',
    '...BB.B..B.BB...',
  ],
  hedgehog: [
    '.....B.B.B.B....',
    '....BbBbBbBbB...',
    '...BbBbBbBbBbB..',
    '..sBbBbBbBbBbBB.',
    '.ssbBbBbBbBbBbB.',
    'kssbbbbbbbbbbbB.',
    '.sssbbbbbbbbbB..',
    '..ss.s....s.....',
  ],
  squirrel: [
    '..........oo....',
    '.........oooo...',
    '....o.o.ooooo...',
    '....ooo..oooo...',
    '...okoo...ooo...',
    '..oooff...ooo...',
    '...ofof..ooo....',
    '....ffoooooo....',
    '....ffooooo.....',
    '....oooooo......',
    '....o.o..o......',
    '...oo.oo.oo.....',
  ],
  hare: [
    '.....e..e.......',
    '.....ep.ep......',
    '.....ep.ep......',
    '.....ee.ee......',
    '....eeeeee......',
    '....ekeekee.....',
    '....eeepeee.....',
    '.....wwww.......',
    '....eeeeeee.....',
    '...eeeeeeeeew...',
    '...eeeeeeeeww...',
    '....ee....ee....',
    '...www...www....',
  ],
  woodpecker: [
    '....rrr.........',
    '...rrrrk........',
    '..kkkwkk........',
    '.yykwwwk........',
    '....kwwkk.......',
    '....kwwwkk......',
    '....kwwkkkk.....',
    '.....kwkkkkk....',
    '......kkkkkk....',
    '.......k.kk.....',
    '......yy.yy.....',
  ],
  duck: [
    '.....GGG........',
    '....GGkGG.......',
    '..yyGGGGG.......',
    '..yy.GGG........',
    '.....wwww.......',
    '....fffffff..f..',
    '...ffffffffffff.',
    '...fffeeffffff..',
    '....ffffffffff..',
    '.....ffffffff...',
    '......oo..oo....',
  ],
  otter: [
    '.....bbbb.......',
    '....bfkbkb......',
    '....bffffb......',
    '.....bppb.......',
    '....bbffbb......',
    '...bbbffbbb.....',
    '...bbbffbbb.....',
    '...bbbbbbbb.....',
    '....bbbbbb.bbb..',
    '....bb..bb...b..',
  ],
  snowman: [
    '.....kkkk.......',
    '.....kkkk.......',
    '....kkrkkk......',
    '.....wwww.......',
    '....wkwwkw......',
    '....wwwooo......',
    '.....wwww.......',
    '...wwwwwwww.....',
    '..wwrrrrrrww....',
    '..wwwwkwwwww....',
    '..wwwwwwwwww....',
    '..wwwwkwwwww....',
    '...wwwwwwww.....',
    '....wwwwww......',
  ],
  musicbox: [
    '....yyyyyyyy....',
    '...yvvvvvvvvy...',
    '...yvvlllllvy...',
    '...yyyyyyyyyy...',
    '..pppppppppppp..',
    '..pyyyyyyyyyyp..',
    '..pypvpypvpyyp.b',
    '..pyyyyyyyyyypbb',
    '..pppppppppppp..',
    '...B........B...',
  ],
  chest: [
    '...BBBBBBBBBB...',
    '..BbbbbbbbbbbB..',
    '..BbbbbbbbbbbB..',
    '..BBBBByBBBBBB..',
    '..BbbbbyybbbbB..',
    '..BbbbbbbbbbbB..',
    '..BbbbbbbbbbbB..',
    '..BBBBBBBBBBBB..',
  ],
  chestOpen: [
    '..BBBBBBBBBBBB..',
    '..BbbbbbbbbbbB..',
    '..BBBBBBBBBBBB..',
    '..BkkkkkkkkkkB..',
    '..BkkkfffkkkkB..',
    '..BbbbbbbbbbbB..',
    '..BbbbbbbbbbbB..',
    '..BBBBBBBBBBBB..',
  ],
  bluebell: [
    '.......G........',
    '......GGG.......',
    '.....GG.uu......',
    '....uuG.uuu.....',
    '...uuuu.uuuu....',
    '...uuuu..uuu....',
    '...u.uu..u.u....',
    '.......G........',
    '.....G.G.G......',
    '......GGG.......',
    '.......G........',
    '......GGG.......',
  ],
  chimes: [
    'BBBBBBBBBBBBBBBB',
    '.l..l..l..l..l..',
    '.l..l..l..l..l..',
    '.c..l..c..l..c..',
    '.c..c..c..c..c..',
    '.c..c..l..c..l..',
    '....c..l..c.....',
    '....l.....c.....',
    '..........l.....',
  ],
  thorns: [
    '..G...G....G....',
    '.GBG.GBGG.GBG...',
    'GBGBGGBGBGBGBG..',
    '.GBGBGBGBGGBGBG.',
    'GBGBGGBGBGBGBGG.',
    '.GBGBBGBGBBGBGB.',
    'GGBGGBGGBGGBGGG.',
    '.BGBBGBGBBGBGB..',
    'GBGBGGBGBGBGBGG.',
    '.GBGBBGBGBBGBGB.',
  ],
  stump: [
    '....bbbbbbb.....',
    '...bnnnnnnnb....',
    '...bnbbbbbnb....',
    '...bnnnnnnnb....',
    '...bbbbbbbbb....',
    '...bBbbBbbBb....',
    '...bBbbBbbBb....',
    '..bbBbbBbbBbb...',
    '.bb.........bb..',
  ],
  crystal: [
    '.......e........',
    '......eEe.......',
    '.....eEEEe......',
    '.....eEeEe......',
    '....eEEeEEe.....',
    '....eEeEEEe.....',
    '....eEEEeEe.....',
    '.....eEEEe......',
    '..E..eEeEe..E...',
    '.EEE.eEEEe.EEE..',
    'EEEEEEEEEEEEEEE.',
  ],
  sign: [
    '..BBBBBBBBBBBB..',
    '..BnnnnnnnnnnB..',
    '..BnBBnBnBBnnB..',
    '..BnnnnnnnnnnB..',
    '..BnBnBBBnBBnB..',
    '..BBBBBBBBBBBB..',
    '.......BB.......',
    '.......BB.......',
    '.......BB.......',
  ],
};

function fromArt(rows: string[], pal = PAL): Pix {
  const p = new Pix(16, 16);
  p.ascii(rows, pal);
  p.outline();
  return p;
}

/** Deti pri sněhuliakovi: dve malé postavičky. */
function drawKids(): Pix {
  const p = new Pix(16, 16);
  const kid = (x: number, hair: string, coat: string) => {
    p.rect(x + 1, 5, 4, 1, hair);
    p.rect(x + 1, 6, 4, 3, SKIN);
    p.rect(x + 1, 6, 4, 1, hair);
    p.px(x + 2, 7, DARK);
    p.px(x + 4, 7, DARK);
    p.rect(x, 9, 6, 4, coat);
    p.rect(x + 1, 13, 1, 2, '#3a3a50');
    p.rect(x + 4, 13, 1, 2, '#3a3a50');
    p.rect(x + 1, 4, 4, 1, '#d9433b');
  };
  kid(1, '#f0c84a', '#4d7fdb');
  kid(9, '#5a3822', '#d9433b');
  p.outline();
  return p;
}

/** Krištáľová brána. */
function drawGate(open: boolean): Pix {
  const p = new Pix(16, 16);
  if (open) {
    p.rect(0, 2, 2, 14, '#7a6aa8');
    p.rect(14, 2, 2, 14, '#7a6aa8');
    p.rect(0, 0, 16, 2, '#7a6aa8');
  } else {
    p.rect(0, 0, 16, 16, '#5a4c86');
    for (let x = 1; x < 16; x += 3) p.rect(x, 1, 1, 15, '#a99de0');
    p.rect(0, 7, 16, 2, '#8a7cc4');
    p.rect(6, 6, 4, 4, '#d8d0ff');
  }
  p.outline();
  return p;
}

/** Ľadový kváder. */
function drawIceBlock(): Pix {
  const p = new Pix(16, 16);
  p.rect(1, 1, 14, 15, '#a9e3f2');
  p.rect(2, 2, 12, 2, '#e6f9ff');
  p.rect(2, 2, 2, 11, '#e6f9ff');
  p.rect(9, 7, 4, 1, '#7fc3dd');
  p.rect(5, 11, 6, 1, '#7fc3dd');
  p.rect(12, 4, 1, 9, '#7fc3dd');
  p.outline('#2c5872');
  return p;
}

/** Ozvena: priesvitná postava (vykreslí sa polopriehľadne). */
function drawEcho(): Pix {
  const p = new Pix(16, 16);
  const c = '#c8d0e0';
  p.rect(5, 1, 6, 6, c);
  p.rect(4, 7, 8, 6, c);
  p.rect(3, 12, 3, 3, c);
  p.rect(7, 13, 2, 3, c);
  p.rect(10, 12, 3, 3, c);
  p.px(6, 3, '#38405a');
  p.px(9, 3, '#38405a');
  p.rect(7, 5, 2, 1, '#38405a');
  p.outline('#6a7490');
  return p;
}

/** Šum: šedý chuchvalec (alebo farebný, keď má pieseň). */
function drawSum(happy: boolean): Pix {
  const p = new Pix(16, 16);
  const cols = happy
    ? ['#f28fb0', '#f5d04a', '#86dcec', '#9d6ad9', '#5bb84f']
    : ['#8a8f9a', '#a3a9b3', '#6c727e'];
  const blobs = [
    [8, 8, 6],
    [4, 9, 4],
    [12, 9, 4],
    [6, 5, 4],
    [10, 5, 4],
    [8, 12, 4],
  ] as const;
  blobs.forEach(([cx, cy, r], i) => {
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++)
        if (x * x + y * y <= r * r) p.px(cx + x, cy + y, cols[i % cols.length]!);
  });
  p.px(6, 8, DARK);
  p.px(10, 8, DARK);
  if (happy) {
    p.rect(7, 11, 3, 1, DARK);
    p.px(6, 10, DARK);
    p.px(10, 10, DARK);
  } else p.rect(7, 11, 3, 1, '#4a4f5a');
  p.outline('#3a3d48');
  return p;
}

/** Svetlušky: pár svetielok (pohyb rieši vykresľovanie). */
function drawFireflies(): Pix {
  const p = new Pix(16, 16);
  for (const [x, y] of [
    [3, 5],
    [10, 3],
    [7, 9],
    [12, 11],
    [4, 12],
  ] as const) {
    p.px(x, y, '#fff7a0');
    p.px(x + 1, y, '#f5d04a');
  }
  return p;
}

/** Svetlý kryštál: prefarbený kryštál. */
const LIT_PAL = { ...PAL, e: '#c9f6ff', E: '#7fd6f0' };

export function drawSprite(id: SpriteId): Pix | null {
  if (id === 'none') return null;
  const look = LOOKS[id];
  if (look) return drawHuman(look, 'down', 0);
  switch (id) {
    case 'kids':
      return drawKids();
    case 'gate':
      return drawGate(false);
    case 'gateOpen':
      return drawGate(true);
    case 'iceblock':
      return drawIceBlock();
    case 'echo':
      return drawEcho();
    case 'sum':
      return drawSum(false);
    case 'sumHappy':
      return drawSum(true);
    case 'fireflies':
      return drawFireflies();
    case 'crystalLit':
      return fromArt(ART.crystal!, LIT_PAL);
    default: {
      const art = ART[id];
      return art ? fromArt(art) : null;
    }
  }
}
