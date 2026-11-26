/**
 * Texty hry (čeština). Riadok začínajúci „* “ je rozprávač, „> “ hovorí hrdinka,
 * ostatné hovorí postava, s ktorou sa práve rozpráva. `{name}` = meno hrdinky (len 1. pád!).
 */
export const NAMES: Record<string, string> = {
  grandpa: 'Dědeček Ladislav',
  musicbox: 'Hrací skříňka',
  baker: 'Pekařka Božena',
  postman: 'Pošťák Vilém',
  boy: 'Kubík',
  bandmaster: 'Kapelník Pazourek',
  anicka: 'Anička',
  mayor: 'Starosta Brumla',
  tonik: 'Strážný Toník',
  rooster: 'Kohout Kokrhel',
  echo: 'Ozvěna',
  echo2: 'Ozvěna',
  owl: 'Sova Rozárka',
  boar: 'Divočák Bručoun',
  hedgehog: 'Ježek Bodlinka',
  squirrel: 'Veverka Zrzinka',
  hare: 'Zajíc Ušák',
  woodpecker: 'Datel Ťukal',
  bluebell: 'Zvonek',
  fisher: 'Rybář Jarda',
  duck: 'Kachna Káča',
  otter: 'Vydra Vilma',
  snowman: 'Sněhulák Fanoušek',
  kids: 'Děti',
  chimes: 'Rampouchy',
  fireflies: 'Světlušky',
  sum: 'Šum',
};

export const UI: Record<string, string> = {
  title: 'Ladička',
  tagline: 'Rozladěné městečko',
  newGame: 'Nová hra',
  continue: 'Pokračovat',
  nameLabel: 'Jak se jmenuješ?',
  namePlaceholder: 'Viola',
  diffLabel: 'Jak dobře posloucháš?',
  'diff.easy': 'Snadná',
  'diff.easy.desc': 'Klávesy se rozsvítí a ukážou názvy tónů.',
  'diff.normal': 'Střední',
  'diff.normal.desc': 'Klávesy se rozsvítí, ale bez názvů tónů.',
  'diff.master': 'Po sluchu',
  'diff.master.desc': 'Nic se neukazuje. Jen posloucháš — jako opravdový muzikant.',
  start: 'Začít',
  back: 'Zpět',
  overwrite: 'Nová hra smaže uloženou. Opravdu začít znovu?',
  midi: 'Připojit klavír (MIDI)',
  'midi.ok': 'Klavír připojen: {name}',
  'midi.none': 'Nenašla jsem žádný klavír. Je zapojený kabelem USB?',
  'midi.denied': 'Prohlížeč nepovolil přístup ke klavíru.',
  'midi.unsupported': 'Tenhle prohlížeč klavír neumí. Zkus Chrome nebo Edge.',
  'midi.sound': 'Zvuk hry i při hře na klavír',
  controls:
    'Šipky — chůze · Mezerník — mluvit a poslouchat · A S D F G H J K — tóny · N — sešit · Esc — menu',
  notebook: 'Notový sešit',
  'notebook.empty': 'Zatím tu nic není. Poslouchej svět kolem sebe!',
  'notebook.hidden':
    'Hraješ po sluchu — melodie si musíš pamatovat. Kdo ti je zahrál, ti je zahraje znovu.',
  'notebook.reverse': 'Pozpátku',
  'notebook.close': 'Zavřít',
  'notebook.tip': 'Melodie hraj blízko věci, na kterou mají působit.',
  menu: 'Pauza',
  resume: 'Pokračovat',
  sound: 'Zvuk: {state}',
  on: 'zapnutý',
  off: 'vypnutý',
  toTitle: 'Hlavní menu',
  saved: 'Hra se ukládá sama.',
  yourTurn: 'Teď ty!',
  listen: 'Poslouchej…',
  miss: 'Skoro! Poslouchej ještě jednou.',
  round: 'Kolo {n} z {m}',
  tuned: 'Naladěno!',
  learned: 'Nová melodie: {spell}',
  nothing: 'Melodie zazněla, ale nic tu na ni neslyší.',
  reverse: 'Objev: melodie zahraná pozpátku dělá opak!',
  compose: 'Zahraj vlastní melodii (aspoň 4 tóny), pak chvilku počkej…',
  continueHint: 'Mezerník',
  'map.dilna': 'Dědečkova dílna',
  'map.mesto': 'Notovice',
  'map.les': 'Starý les',
  'map.jezero': 'Horské jezero',
  'map.jeskyne': 'Šumova jeskyně',
  'spell.open': 'Otevři',
  'spell.~open': 'Zavři',
  'spell.wake': 'Probuď',
  'spell.~wake': 'Uspi',
  'spell.grow': 'Rosti',
  'spell.~grow': 'Vadni',
  'spell.freeze': 'Mráz',
  'spell.~freeze': 'Tání',
  'spell.light': 'Světlo',
  'spell.~light': 'Tma',
  colorLabel: 'Barvy',
  endTitle: 'Notovice zase zpívají',
  endText:
    'Písničky se vrátily do Notovic, do lesa i k jezeru. Večer bylo Velké ladění a zpívali všichni — pekařka, pošťák, zvířátka z lesa, sněhulák, a dokonce i Šum. Od té doby pomáhá dědečkovi ladit klavíry a jeho písničku si v Notovicích pískají dodnes.',
  endStats: 'Čas hry: {time} · Naladěno: {tuned} · Melodií: {spells}',
  endCredits: 'Hudbu světu vrátila: {name}',
  endSong: 'Šumova písnička: {song}',
  endMenu: 'Hlavní menu',
};

export const DIALOG: Record<string, string[]> = {
  // ---- dílna ----
  'dilna.grandpa.1': [
    'Á, už jsi vzhůru! Dneska je v Notovicích Velké ladění. Celé městečko spolu zazpívá a zvon na náměstí to zakončí.',
    'Jako ladič mám plné ruce práce. A ty mi pomůžeš.',
    'Tady máš moji ladičku. Kdo ji drží, slyší, jak věci zpívají — dveře, kytky, zvířata, dokonce i vítr.',
    '* {name} dostala kouzelnou ladičku! Dole se objevila klaviatura. Hraje se na ni klávesami A S D F G H J K (tóny C D E F G A H C²), myší, nebo na opravdový klavír připojený kabelem.',
    'Zkus si poslechnout tamhle tu starou hrací skříňku. Přistup k ní a zmáčkni mezerník.',
  ],
  'dilna.grandpa.2': ['Hrací skříňka stojí vpravo. Přistup k ní a poslouchej (mezerník).'],
  'dilna.box.locked': ['* Krásná stará skříňka. Bez ladičky z ní ale není nic slyšet.'],
  'dilna.box.learned': [
    '* Skříňka zacinkala čtyři tóny a víčko se samo otevřelo.',
    '* {name} se naučila melodii OTEVŘI: C E G C².',
    '* Stačí ji zahrát poblíž něčeho zavřeného — a ono se to otevře.',
  ],
  'dilna.grandpa.3': [
    'Výborně! A teď to zkus u té staré truhly vlevo dole. Klíč se ztratil před dvaceti lety, ale melodie žádný klíč nepotřebuje.',
  ],
  'dilna.chest.talk': ['* Stará dřevěná truhla. Je zamčená a klíč nikde.'],
  'dilna.chest.empty': ['* Truhla je prázdná. Sešit už má {name} u sebe.'],
  'dilna.chest.open': [
    '* Truhla cvakla a víko se zvedlo.',
    '* Uvnitř leží malý notový sešit. Na první straně stojí: „Kdo poslouchá, ten zahraje.“',
    '* {name} získala Notový sešit! Otevírá se klávesou N. Zapisují se do něj všechny melodie, které se naučí.',
  ],
  'dilna.grandpa.4': [
    'Můj starý sešit! Dvacet let jsem ho hledal. Tak to je dneska šťastný den, co říkáš na…',
    '* Najednou se ozve strašlivé SKŘÍÍÍÍP. Okna zarachotí a pod dveřmi se dovnitř valí šedá mlha.',
    'Šum! Šum se vrátil! Ten šedý mrak, co krade písničky…',
    'Podívej se z okna — všechno venku zešedlo. Lidé zapomněli svoje písničky a celé městečko je rozladěné.',
    'Dílnu ochránila ladička. Ale venku…',
    'Musíš Notovice znovu naladit. Rozladění lidé ti zazpívají kousek písničky, který si ještě pamatují. Ty ho po nich zopakuj — a písnička i barvy se jim vrátí.',
    'Tak běž. A pamatuj: nejdřív pořádně poslouchej, potom hraj.',
  ],
  'dilna.grandpa.5': [
    'Venku poslouchej lidi i zvířata. Když ti někdo zazpívá, zopakuj to po něm. A co se naučíš, najdeš v sešitě (N).',
  ],
  'dilna.blocked': ['* Dědeček od ponku volá, že ještě něco potřebuje. Ven se půjde až potom.'],

  // ---- Notovice ----
  'mesto.enter': [
    '* Notovice. Ještě ráno tu všechno hrálo barvami. Teď je městečko šedé a ztichlé.',
    '* Lidé bloudí ulicemi a mumlají útržky písniček, které si nemůžou vybavit.',
  ],
  'mesto.sign': [
    '* „Notovice — městečko, kde zpívá každý.“ Někdo pod to křídou připsal: „Kromě Šumu.“',
  ],
  'mesto.baker.intro': [
    'Ach jo… Peču rohlíky a vždycky si u toho zpívám. Ale dneska si nemůžu vzpomenout jak.',
    'Zazpívám ti, co mi zbylo. Zopakuješ mi to?',
  ],
  'mesto.baker.thanks': ['To je ono! Cítíš tu vůni? A podívej — moje zástěra je zase červená!'],
  'mesto.baker.after': ['Ke každému rohlíku jedna písnička. Děkuju ti!'],
  'mesto.postman.intro': [
    'Dopisy, dopisy… Kam jsem to chtěl nést? Když jsem si pískal svoji melodii, vždycky jsem trefil.',
    'Poslouchej, tohle mi z ní zbylo.',
  ],
  'mesto.postman.thanks': [
    'Juchů! Už vím — dopis pro starostu, balík pro pekařku a pohled pro tebe! …Dělám si legraci, pro tebe nic nemám. Zatím.',
  ],
  'mesto.postman.after': ['Pošta zase chodí včas. Ty to se zpíváním fakt umíš.'],
  'mesto.boy.intro': [
    'Já jsem Kubík. Máma mi zpívá, když nemůžu usnout. Jenže teď si tu písničku nepamatuje ani ona, ani já.',
    'Kousek si pamatuju. Pomůžeš mi?',
  ],
  'mesto.boy.thanks': ['Jo! To je ona! Běžím ji zazpívat mámě!'],
  'mesto.boy.after': ['Až budu velký, budu mít kapelu. A ty v ní budeš hrát na klavír, jo?'],
  'mesto.bandmaster.intro': [
    'Jsem kapelník Pazourek. Dnes jsme měli hrát na Velkém ladění, ale moje kapela zapomněla úplně všechno. Já taky.',
    'Zahraju ti začátek naší skladby. Je trochu delší, dávej pozor.',
  ],
  'mesto.bandmaster.thanks': ['Bravo! Bravissimo! S takovým sluchem bys mohla dirigovat!'],
  'mesto.bandmaster.after': ['Až bude městečko zase celé, zahrajeme všichni spolu.'],
  'mesto.mayor.1': [
    'Já jsem starosta Brumla. Na náměstí se prý usadila Ozvěna, Šumova pomocnice.',
    'Ukáže se jen tomu, kdo naladí celé městečko — pekařku, pošťáka, Kubíka i kapelníka. Pak jí musíš ukázat, že posloucháš líp než ona.',
  ],
  'mesto.mayor.2': [
    'Zvon zase zvoní! Notovice ti to nikdy nezapomenou.',
    'Šum prý odletěl k lesu. Ale Toník v bráně pořád spí…',
  ],
  'mesto.anicka.1': [
    'Kohout Kokrhel na statku za plotem kokrhá pořád stejně, i když je všechno šedé.',
    'Babička říká, že jeho kokrhání probudí i medvěda.',
  ],
  'mesto.anicka.2': ['Strážný Toník usnul přímo v bráně do lesa. Kdyby ho tak něco vzbudilo…'],
  'mesto.anicka.3': ['V lese je krásně, ale bez písniček tam musí být smutno.'],
  'mesto.rooster.learned': [
    'Kykyrykýýý!',
    '* Kohoutí kokrhání má čtyři tóny: G E G C².',
    '* {name} se naučila melodii PROBUĎ. Kdo spí, ten se vzbudí.',
  ],
  'mesto.tonik.asleep': ['* Strážný Toník spí opřený o bránu a chrápe, až se plot třese.'],
  'mesto.tonik.sleeptalk': [
    'Chrrr… Až… až zazvoní zvon na náměstí… chrrr… pak vstanu…',
    '* Toník se jen převalil na druhý bok. Asi musí nejdřív zaznít zvon.',
  ],
  'mesto.tonik.woke': [
    'Cože? Kdo? Já nespím! …No dobře, trochu jsem si zdříml.',
    'Zvon zvoní, to je dobré znamení. Brána je volná — do lesa tudy!',
  ],
  'mesto.tonik.awake': [
    'V lese bydlí spousta zvířat. Taky zapomněla svoje písničky, tak na ně buď hodná.',
  ],
  'mesto.gate.blocked': ['* V bráně spí Toník. Projít se nedá.'],
  'mesto.echo.intro': [
    '* U kašny se ze stínu vynoří průsvitná šedá postava. Každé slovo opakuje dvakrát.',
    'Já jsem Ozvěna… Ozvěna… Šum mi svěřil písničky Notovic… Notovic…',
    'Chceš je zpátky? Tak opakuj po mně. Každé kolo bude delší… delší…',
  ],
  'mesto.echo.win': [
    'Ach… ty posloucháš líp než ozvěna… ozvěna… Vracím, co patří Notovicím…',
    '* Ozvěna se rozplynula. Na věži se rozezněl zvon a Notovice se rozzářily všemi barvami!',
  ],

  // ---- les ----
  'les.enter': [
    '* Starý les za Notovicemi. Obvykle tu všechno švitoří, šumí a bzučí.',
    '* Teď je tu ticho. Jen potok šedě bublá.',
  ],
  'les.bluebell.learned': [
    '* Zvonek na mýtině se rozhoupal a zazvonil: D E F G. Tóny šplhají nahoru jako stonek ke slunci.',
    '* {name} se naučila melodii ROSTI. Co je zasazené, vyroste.',
  ],
  'les.owl.hint': [
    'Huhú. Vidím, že nosíš ladičku. Řeknu ti tajemství, které znají jen sovy.',
    'Každá melodie má dvě strany. Když ji zahraješ pozpátku, udělá pravý opak.',
    'Kohoutí budíček pozpátku je ukolébavka. A melodie růstu pozpátku nechá věci uvadnout. Huhú.',
  ],
  'les.owl.after': ['Huhú! Tak už to víš. Dopředu a pozpátku — jako den a noc.'],
  'les.boar.angry': ['Chro! Chro! Nikdo neprojde! Jsem rozladěný a mám zlou náladu! CHRO!'],
  'les.boar.sleep': [
    '* Ukolébavka… Divočák zívl, zamlaskal a svalil se do mechu. Spí jako mimino.',
  ],
  'les.boar.asleep': ['* Bručoun spokojeně chrupe. Raději ho nebudit.'],
  'les.boar.wake': ['CHRO?! Kdo mě budí?', '* Divočák se zase postavil doprostřed cesty. Jejda.'],
  'les.vine.talk': [
    '* U potoka trčí starý pařez se suchou lianou. Kdysi po ní zvířata přecházela na druhý břeh.',
  ],
  'les.vine.grown': ['* Liána se zazelenala, natáhla se přes potok a spletla se v pevný most.'],
  'les.vine.after': ['* Zelený most z liány. Pevně drží.'],
  'les.thorns.talk': ['* Hustý trnitý keř. Za ním je slyšet tiché, smutné funění.'],
  'les.thorns.gone': ['* Trní zvadlo, zkroutilo se a rozpadlo na prach. Cesta je volná!'],
  'les.hedgehog.intro': [
    'Funí, funí… Zamotal jsem se do trní a tam jsem ztratil svoji písničku.',
    'Zazpívám ti, co si pamatuju.',
  ],
  'les.hedgehog.thanks': ['Fuň fuň! Moje bodlinky jsou zase hnědé! Děkuju!'],
  'les.hedgehog.after': ['Už se do trní nezamotám. Asi.'],
  'les.squirrel.intro': [
    'Schovala jsem si oříšky a písničku taky, ale nevím kam! Zbyl mi jen kousek, poslouchej!',
  ],
  'les.squirrel.thanks': ['Hurá! Teď si vzpomenu i na oříšky! …Nevzpomenu. Ale nevadí!'],
  'les.squirrel.after': ['Hop, hop, z větve na větev!'],
  'les.hare.intro': [
    'Jsem Ušák a mám nejlepší uši v lese. Jenže moje písnička mi z nich vypadla.',
    'Zahraješ mi ji?',
  ],
  'les.hare.thanks': ['Slyším! Zase slyším svou písničku! Ty máš taky výborné uši.'],
  'les.hare.after': ['Kdyby sis něco nepamatovala, zastav se. Uši mám velké.'],
  'les.woodpecker.intro': [
    'Ťuk ťuk ťuk! Moje písnička se ťuká do kůry. Jenže teď je kůra šedá a já nevím, jak dál.',
    'Ťukni to po mně!',
  ],
  'les.woodpecker.thanks': ['Ťuk-ťuk-ťuk-ťuk! To je ono! Les zase zní!'],
  'les.woodpecker.after': ['Ťuk! Ťuk! Ťuk!'],
  'les.echo.intro': [
    'Zase ty… ty… V lese jsou písničky delší… delší…',
    'A já si je pamatuju všechny… všechny…',
  ],
  'les.echo.win': [
    'Ach… zase prohra… prohra… Les je tvůj…',
    '* Ozvěna zmizela a les se rozezněl. Cesta na sever, k horskému jezeru, je volná.',
  ],
  'les.exit.blocked': [
    '* Na sever se táhne hustá šedá mlha. Drží ji tu Ozvěna — objeví se, až budou zvířátka naladěná.',
  ],

  // ---- jezero ----
  'jezero.enter': [
    '* Horské jezero. Na druhém břehu, mezi skalami, zeje vchod do jeskyně. Šum prý bydlí tam.',
    '* Jenže jezero je hluboké a studené a loďka nikde.',
  ],
  'jezero.kids.1': [
    'Stavěli jsme sněhuláka a on najednou přestal zpívat!',
    'Rampouchy na skále u jezera ale ještě cinkají, slyšíš? Když zazvoní, všechno kolem zamrzne.',
  ],
  'jezero.kids.2': ['Sáňkovat po jezeře! To by byla jízda!'],
  'jezero.chimes.learned': [
    '* Rampouchy se rozhoupaly a zacinkaly: C² A F D. Tóny padají jako sněhové vločky.',
    '* {name} se naučila melodii MRÁZ. Voda zamrzne a bude se po ní dát chodit.',
  ],
  'jezero.lake.frozen': [
    '* Jezero zapraskalo a pokrylo se silným, třpytivým ledem. Teď se po něm dá přejít!',
  ],
  'jezero.lake.melt': ['* Led roztál a jezero se zase vlní.'],
  'jezero.ice.talk': ['* Vchod do jeskyně zatarasil obrovský kus ledu. Studí, až to štípe.'],
  'jezero.ice.melt': [
    '* Mráz pozpátku… Ledový kvádr povolil, stekl po skále a zmizel. Vchod do jeskyně je volný!',
  ],
  'jezero.fisher.intro': [
    'Ryby nezaberou, když si nezpívám. A já si nemůžu vzpomenout.',
    'Tohle mi zbylo — zahraješ mi to?',
  ],
  'jezero.fisher.thanks': ['Jé, hned mi zabrala štika! …Pustím ji, ať si taky zazpívá.'],
  'jezero.fisher.after': ['Kdybys chtěla rybařit, půjčím ti prut.'],
  'jezero.duck.intro': [
    'Kvá! Kvá-kvá! Kachňata čekají na ukolébavku a já ji neumím! Pomoz mi, kvá!',
  ],
  'jezero.duck.thanks': ['Kvá-kvá-kvá! Děkuju, děkuju!'],
  'jezero.duck.after': ['Kachňata už spinkají. Psst!'],
  'jezero.otter.intro': [
    'Vydry si zpívají při plavání. Moje písnička je dlouhá jako jezero.',
    'Zvládneš ji?',
  ],
  'jezero.otter.thanks': ['Šplouch! Ty jsi ještě lepší než ozvěna!'],
  'jezero.otter.after': ['Až jezero roztaje, zaplavu si.'],
  'jezero.snowman.intro': [
    'Ahoj! Já jsem Fanoušek. Děti mě postavily a zazpívaly mi písničku, a pak… šššš.',
    'Pamatuju si jen kousek.',
  ],
  'jezero.snowman.thanks': [
    'To je ona! A mám zase mrkvový nos. Teda… měl jsem ho pořád. Ale teď je ORANŽOVÝ!',
  ],
  'jezero.snowman.after': ['Hlavně ať nepřijde obleva.'],

  // ---- jeskyně ----
  'jeskyne.enter': [
    '* V jeskyni je tma jako v pytli. Z hloubi se ozývá tiché, smutné šumění.',
    '* Kousek vpředu se ve tmě něco třpytí.',
  ],
  'jeskyne.fireflies.learned': [
    '* Světlušky se slétly kolem ladičky a zabzučely: E G A C².',
    '* {name} se naučila melodii SVĚTLO. Co umí svítit, rozsvítí se.',
  ],
  'jeskyne.crystal.talk': [
    '* Velký zhaslý krystal. Uvnitř se slabě míhá světélko, jako by na něco čekalo.',
  ],
  'jeskyne.crystal.lit': ['* Krystal svítí a tiše zvoní.'],
  'jeskyne.crystal': ['* Krystal se rozzářil a jeskyni zalilo barevné světlo.'],
  'jeskyne.door.talk': [
    '* Krystalová brána. Kolem ní jsou čtyři zhaslé značky — asi patří ke krystalům v jeskyni.',
  ],
  'jeskyne.door.locked': [
    '* Brána se zachvěla, ale neotevřela. Nejdřív musí svítit všechny čtyři krystaly.',
  ],
  'jeskyne.door.open': [
    '* Brána se s cinknutím rozestoupila. Za ní je slyšet šum — hlasitější a smutnější než kdy předtím.',
  ],
  'jeskyne.sum.intro': [
    '* Uprostřed jeskyně se vznáší šedý chuchvalec mlhy. Šumí, skřípe a praská.',
    'Šššš… Proč jsi přišla? Šššš… Všechny písničky mám já. Jenže mně nehrají…',
    'Každý má svou písničku. Jenom já ne. Já umím jen šumět… šššš…',
    'Jestli mi je chceš vzít, musíš poslouchat ještě líp než Ozvěna. Šššš!',
  ],
  'jeskyne.sum.compose': [
    'Šššš… ty jsi všechno zopakovala…',
    'Víš, proč jsem ty písničky bral? Chtěl jsem taky jednu. Svoji vlastní.',
    'Složíš mi nějakou? Zahraj mi svoji melodii — aspoň čtyři tóny, jakékoli. Až budeš hotová, chvilku počkej.',
  ],
  'sum.short': ['Šššš… to bylo moc krátké. Aspoň čtyři tóny, prosím…'],
  'jeskyne.sum.song': [
    '* Šum chvíli mlčel. Pak tiše zopakoval melodii, tón po tónu.',
    'To… to je moje? Moje vlastní písnička?',
    '* Šedá mlha se rozzářila všemi barvami. Šum se zatočil, zasmál se a z jeho mlhy vylétly stovky ztracených písniček zpátky do světa.',
    'Děkuju. Už nikdy nebudu brát cizí písničky. Mám svoji!',
  ],
  'jeskyne.sum.after': ['Ššš-la-la! Moje písnička!'],
};

/** Strany rozhovoru so známym menom hovoriaceho. */
export interface Page {
  who: string | null;
  text: string;
  narrator: boolean;
}

export function pages(key: string, who: string | undefined, name: string): Page[] {
  const lines = DIALOG[key] ?? [key];
  return lines.map((line) => {
    const fill = (s: string) => s.replace(/\{name\}/g, name);
    if (line.startsWith('* ')) return { who: null, text: fill(line.slice(2)), narrator: true };
    if (line.startsWith('> ')) return { who: name, text: fill(line.slice(2)), narrator: false };
    return { who: who ? (NAMES[who] ?? null) : null, text: fill(line), narrator: !who };
  });
}

export function t(key: string, vars: Record<string, string | number> = {}): string {
  const s = UI[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
}
