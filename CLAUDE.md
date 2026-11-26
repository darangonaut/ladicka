# Ladička

- Hudobná adventúra zhora pre 11-ročnú klaviristku (dcéra používateľa), inšpirovaná hrou Loom: melódie
  namiesto inventára. Koncept „Rozladěné městečko“: rozladené postavy zaspievajú frázu, hráčka ju zopakuje
  a mapa dostane farby. Kúzla majú 4 tóny a odzadu robia opak. Ozvena = súboj s predlžujúcimi sa frázami.
- **Jazyk hry: čeština** (len `cs`, texty v `src/ui/texts.ts`). Hrdinka je dievča (ženský rod). `{name}`
  je meno, ktoré si hráčka zadá: používať ho len v 1. páde, nikdy neoslovovať v 5. páde.
- Primárne pre počítač (klávesnica + myš + voliteľne skutočný klavír cez Web MIDI). Mobil sa nerieši.
- Grafika ani hra nesmú kopírovať Zeldu ani Loom (mená, postavy, mapy, hudbu): len žáner a štýl.
- `src/game/` je čistá deterministická logika bez PixiJS a DOM (vynútené ESLintom). Mapy sú ASCII
  v `src/game/maps.ts` (legenda dlaždíc v `tiles.ts`, ostatné znaky sú objekty).
- Po zmene máp musí prejsť `tests/playthrough.test.ts` (hltavý hráč prejde celú hru a naladí všetky
  postavy). `tests/texts.test.ts` stráži, že každý text z máp existuje.
- V dev režime je hra v konzole ako `window.game` (teleport: `game.world.goTo('les', '@')`).
- Overenie: `npm run typecheck && npm run lint && npm test`.
