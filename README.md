# Ladička — Rozladěné městečko

Hudobná adventúra v štýle starých akčných hier zhora, inšpirovaná tým, ako sa hrala **Loom** (1990):
namiesto inventára a slovies sa hrajú **melódie**. Hra je po česky a je určená pre deti, ktoré hrajú
na klavír.

**Hrať online:** https://darangonaut.github.io/ladicka/

![Úvod](docs/uvod.png)

## Príbeh

V Notoviciach je deň Veľkého ladenia. Keď hrdinka dostane od dedka ladiča kúzelnú ladičku, priletí
Šum (šedý mrak, ktorý kradne pesničky) a celé mestečko zošedne a rozladí sa. Ľudia aj zvieratá
zabudli svoje pesničky a pamätajú si z nich len kúsok.

![Sivé mestečko](docs/sive-mestecko.png)

## Ako sa hrá

- **Rozladené postavy** zaspievajú kúsok svojej pesničky a hráčka ho zopakuje. Za každú naladenú
  postavu sa do mapy vráti časť farieb a hudba sa prestane rozlaďovať (ukazovateľ „Barvy“ vľavo hore).
- **Kúzelné melódie** (ako „drafty“ v Loome) majú štyri tóny. Učí sa ich počúvaním sveta: hracej
  skrinky, kohúta, zvončeka, rampúchov aj svetlušiek. Zahrá ich blízko veci, na ktorú majú pôsobiť.
- **Odzadu robí melódia opak:** z melódie Probuď je Uspi, z Rosti je Vadni, z Mrazu je Tání.
- **Ozvena** sa ukáže, keď je naladená celá oblasť. V súboji opakuje stále dlhšie frázy.
- **Šum** na konci chce vlastnú pesničku: hráčka mu ju zloží, a tá sa ukáže na konci hry.

![Ozvena v naladenom mestečku](docs/ozvena.png)

| Melódia | Tóny     | Odzadu |
| ------- | -------- | ------ |
| Otevři  | C E G C² | Zavři  |
| Probuď  | G E G C² | Uspi   |
| Rosti   | D E F G  | Vadni  |
| Mráz    | C² A F D | Tání   |
| Světlo  | E G A C² | Tma    |

![Notový sešit](docs/zapisnik.png)

Oblasti: Dědečkova dílna → Notovice → Starý les → Horské jezero → Šumova jeskyně (tmavá, svetlo
treba priniesť melódiou).

![Jaskyňa](docs/jaskyna.png)

## Ovládanie (počítač)

| Kláves                | Akcia                               |
| --------------------- | ----------------------------------- |
| Šípky                 | chôdza                              |
| Medzerník / Enter     | hovoriť, počúvať, ďalej v rozhovore |
| A S D F G H J K (1–8) | tóny C D E F G A H C²               |
| N                     | notový zošit                        |
| Esc                   | menu                                |

Na klaviatúru dole sa dá klikať myšou. **Skutočný klavír** (digitálne piano alebo keyboard
s USB/MIDI) sa pripojí tlačidlom „Připojit klavír (MIDI)“ (Chrome, Edge). Hrá sa na bielych
klávesoch, každá oktáva sa zloží do jednej a C od C5 vyššie je C². Zvuk hry sa pri hre na klavír
predvolene vypne, lebo klavír znie sám.

## Obťažnosti

- **Snadná:** klávesy sa rozsvietia a nad postavou je názov tónu.
- **Střední:** klávesy sa rozsvietia, bez názvov.
- **Po sluchu:** nič sa neukazuje, ani v zošite. Ako najťažšia obťažnosť v Loome.

## Vývoj

TypeScript + Vite + PixiJS 8. Grafika (pixel art) aj zvuk (Web Audio) sa generujú v kóde, hra nemá
žiadne súbory obrázkov ani zvukov.

```bash
npm install
npm run dev          # vývojový server
npm run typecheck && npm run lint && npm test
npm run deploy:pages # GitHub Pages
```

- `src/game/` je čistá logika bez PixiJS a DOM: tóny, melódie, mapy (ASCII) a svet.
- `tests/playthrough.test.ts` je automatický hráč, ktorý prejde celú hru od dielne až po Šumovu pesničku.
- Texty sú v `src/ui/texts.ts`.
