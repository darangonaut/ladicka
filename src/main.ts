import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/600.css';
import './styles.css';
import { Application } from 'pixi.js';
import { Audio } from '@/audio/audio';
import { MAPS, MESTO, START_MAP, START_SPAWN } from '@/game/maps';
import { NOTE_COLORS, NOTE_NAMES, type Note } from '@/game/notes';
import {
  clearGame,
  loadGame,
  loadSettings,
  writeGame,
  writeSettings,
  type Settings,
  type Store,
} from '@/game/save';
import { castNotes, SPELL_ORDER, type Cast } from '@/game/spells';
import type { Ev, Voice } from '@/game/types';
import { newSave, parseMap, spawnPos, World, type Difficulty } from '@/game/world';
import { Keyboard, Midi, NOTE_KEY_LABELS, type Command, type MidiStatus } from '@/input/input';
import { Renderer } from '@/render/renderer';
import { drawMap } from '@/render/tiles';
import { pages, t, type Page } from '@/ui/texts';

const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document): T =>
  root.querySelector(sel) as T;

const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;

type State = 'title' | 'play' | 'ending';

interface DialogState {
  queue: { key: string; page: Page; index: number }[];
  shown: number;
  full: string;
}

class Game {
  private renderer: Renderer;
  private audio = new Audio();
  private keyboard = new Keyboard();
  private midi = new Midi();
  private store: Store | null;
  private settings: Settings;
  world: World | null = null;
  private state: State = 'title';
  private dialog: DialogState | null = null;
  private notebookOpen = false;
  private menuOpen = false;
  private pendingEnding = false;
  private toastTimer = 0;
  private saveTimer = 0;
  private diff: Difficulty = 'normal';
  private keyEls: HTMLElement[] = [];
  private lastColor = -1;
  private fading = false;

  constructor(app: Application) {
    this.store = (() => {
      try {
        return window.localStorage;
      } catch {
        return null;
      }
    })();
    this.settings = loadSettings(this.store);
    this.audio.muted = this.settings.muted;
    this.renderer = new Renderer(app);
    this.renderer.layout();
    this.buildPiano();
    this.bindUi();
    this.applyTexts();
    this.keyboard.onAny = () => this.audio.unlock();
    this.keyboard.onNote = (n) => this.note(n, false);
    this.keyboard.onCommand = (c) => this.command(c);
    this.keyboard.captures = () => this.state === 'play' && !this.menuOpen;
    this.midi.onNote = (n) => this.note(n, true);
    window.addEventListener('resize', () => this.renderer.layout());
    window.addEventListener('pointerdown', () => this.audio.unlock());
    document.addEventListener('visibilitychange', () => this.persist());
    this.showTitle();
    app.ticker.add((tk) => this.tick(Math.min(0.05, tk.deltaMS / 1000)));
  }

  // ---- rozhranie ----

  private buildPiano(): void {
    const keys = $('#piano .keys');
    NOTE_NAMES.forEach((name, i) => {
      const k = document.createElement('div');
      k.className = 'key';
      k.style.setProperty('--c', hex(NOTE_COLORS[i]!));
      k.innerHTML = `<span class="stripe"></span><span class="name">${name}</span><span class="hint">${NOTE_KEY_LABELS[i]}</span>`;
      k.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.audio.unlock();
        this.note(i as Note, false);
      });
      keys.appendChild(k);
      this.keyEls.push(k);
    });
    // Čierne klávesy len na ozdobu (C#, D#, F#, G#, A#).
    for (const after of [0, 1, 3, 4, 5]) {
      const b = document.createElement('div');
      b.className = 'black';
      b.style.left = `${8 + (after + 1) * 55 - 16}px`;
      keys.appendChild(b);
    }
  }

  private flashKey(n: Note, cls: 'down' | 'lit', ms: number): void {
    const k = this.keyEls[n];
    if (!k) return;
    k.classList.add(cls);
    window.setTimeout(() => k.classList.remove(cls), ms);
  }

  private bindUi(): void {
    $('.continue').addEventListener('click', () => this.continueGame());
    $('.new').addEventListener('click', () => {
      if (loadGame(this.store) && !window.confirm(t('overwrite'))) return;
      $('.menu-main').hidden = true;
      $('.new-form').hidden = false;
      $<HTMLInputElement>('.hero-name').focus();
    });
    $('.back').addEventListener('click', () => {
      $('.menu-main').hidden = false;
      $('.new-form').hidden = true;
    });
    $('.new-form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.newGame();
    });
    const diffs = $('.diffs');
    for (const d of ['easy', 'normal', 'master'] as Difficulty[]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'diff';
      b.dataset.diff = d;
      b.addEventListener('click', () => {
        this.diff = d;
        diffs.querySelectorAll('.diff').forEach((x) => x.classList.toggle('on', x === b));
      });
      diffs.appendChild(b);
    }
    for (const sel of ['.midi-btn', '.midi-btn2'])
      $(sel).addEventListener('click', () => void this.connectMidi());
    for (const sel of ['.midi-sound', '.midi-sound2'])
      $<HTMLInputElement>(sel).addEventListener('change', (e) => {
        this.settings.midiSound = (e.target as HTMLInputElement).checked;
        writeSettings(this.store, this.settings);
        this.applyTexts();
      });
    $('.nb-btn').addEventListener('click', () => this.toggleNotebook());
    $('.nb-close').addEventListener('click', () => this.toggleNotebook(false));
    $('.mute-btn').addEventListener('click', () => this.toggleMute());
    $('.menu-btn').addEventListener('click', () => this.toggleMenu());
    $('.resume').addEventListener('click', () => this.toggleMenu(false));
    $('.sound').addEventListener('click', () => this.toggleMute());
    $('.to-title').addEventListener('click', () => {
      this.persist();
      this.toggleMenu(false);
      this.showTitle();
    });
    $('.end-menu').addEventListener('click', () => this.showTitle());
    $('#dialog').addEventListener('pointerdown', () => this.advanceDialog());
  }

  private applyTexts(): void {
    $('.logo').textContent = t('title');
    $('.tagline').textContent = t('tagline');
    $('.continue').textContent = t('continue');
    $('.new').textContent = t('newGame');
    $('.name-label').textContent = t('nameLabel');
    $<HTMLInputElement>('.hero-name').placeholder = t('namePlaceholder');
    $('.diff-label').textContent = t('diffLabel');
    $('.diffs')
      .querySelectorAll<HTMLButtonElement>('.diff')
      .forEach((b) => {
        const d = b.dataset.diff!;
        b.innerHTML = `${t(`diff.${d}`)}<small>${t(`diff.${d}.desc`)}</small>`;
        b.classList.toggle('on', d === this.diff);
      });
    $('.back').textContent = t('back');
    $('.start').textContent = t('start');
    for (const sel of ['.midi-btn', '.midi-btn2']) $(sel).textContent = t('midi');
    for (const sel of ['.midi-sound', '.midi-sound2']) {
      const box = $<HTMLInputElement>(sel);
      box.checked = this.settings.midiSound;
      box.parentElement!.querySelector('span')!.textContent = t('midi.sound');
    }
    $('.controls').textContent = t('controls');
    $('.menu-controls').textContent = t('controls');
    $('.nb-title').textContent = t('notebook');
    $('.nb-close').textContent = t('notebook.close');
    $('.menu-title').textContent = t('menu');
    $('.resume').textContent = t('resume');
    $('.sound').textContent = t('sound', { state: t(this.audio.muted ? 'off' : 'on') });
    $('.to-title').textContent = t('toTitle');
    $('.end-menu').textContent = t('endMenu');
    $('.mute-btn').style.opacity = this.audio.muted ? '0.45' : '1';
  }

  private async connectMidi(): Promise<void> {
    this.audio.unlock();
    const status: MidiStatus = await this.midi.connect();
    const text =
      status.kind === 'ok' ? t('midi.ok', { name: status.name }) : t(`midi.${status.kind}`);
    for (const sel of ['.midi-status', '.midi-status2']) $(sel).textContent = text;
  }

  private toast(text: string, ms = 2200): void {
    const el = $('#toast');
    el.textContent = text;
    el.classList.add('show');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => el.classList.remove('show'), ms);
  }

  // ---- obrazovky ----

  private showTitle(): void {
    this.state = 'title';
    this.world = null;
    this.dialog = null;
    this.pendingEnding = false;
    for (const id of ['#hud', '#piano', '#prompt', '#dialog', '#notebook', '#menu', '#ending'])
      $(id).hidden = true;
    $('#title').hidden = false;
    $('.menu-main').hidden = false;
    $('.new-form').hidden = true;
    $('.continue').hidden = !loadGame(this.store);
    this.paintArt($<HTMLCanvasElement>('#title .title-art'));
    this.renderer.root.visible = false;
  }

  /** Pozadie úvodu a konca: farebné Notovice. */
  private paintArt(art: HTMLCanvasElement): void {
    const src = drawMap(parseMap(MESTO), 0);
    art.width = src.width;
    art.height = src.height;
    art.getContext('2d')!.drawImage(src, 0, 0);
  }

  private newGame(): void {
    const name =
      $<HTMLInputElement>('.hero-name').value.trim().slice(0, 16) || t('namePlaceholder');
    const start = MAPS.find((m) => m.id === START_MAP)!;
    const [x, y] = spawnPos(start, START_SPAWN);
    clearGame(this.store);
    this.start(new World(MAPS, newSave(name, this.diff, START_MAP, x, y)));
  }

  private continueGame(): void {
    const save = loadGame(this.store);
    if (!save) return;
    this.start(new World(MAPS, save));
  }

  private start(w: World): void {
    this.audio.unlock();
    this.world = w;
    this.diff = w.difficulty;
    this.state = 'play';
    $('#title').hidden = true;
    $('#ending').hidden = true;
    $('#hud').hidden = false;
    document.body.classList.toggle('hide-names', false);
    this.renderer.root.visible = true;
    this.keyboard.clear();
    this.refreshHud();
    this.events(w.drain());
    this.persist();
  }

  private showEnding(): void {
    const w = this.world;
    if (!w) return;
    this.state = 'ending';
    this.persist();
    for (const id of ['#hud', '#piano', '#prompt', '#dialog']) $(id).hidden = true;
    $('#ending').hidden = false;
    this.paintArt($<HTMLCanvasElement>('.end-art'));
    $('.end-title').textContent = t('endTitle');
    $('.end-text').textContent = t('endText');
    const song = (w.objs['song'] ?? '')
      .split('')
      .map((c) => NOTE_NAMES[Number(c)] ?? '')
      .join(' ');
    $('.end-song').textContent = song ? t('endSong', { song }) : '';
    const mins = Math.floor(w.time / 60);
    const secs = Math.floor(w.time % 60);
    const tuned = [...w.flags].filter((f) => f.startsWith('tuned:')).length;
    $('.end-stats').textContent = t('endStats', {
      time: `${mins}:${String(secs).padStart(2, '0')}`,
      tuned,
      spells: w.learned.length,
    });
    $('.end-credits').textContent = t('endCredits', { name: w.name });
  }

  private refreshHud(): void {
    const w = this.world;
    if (!w) return;
    $('.place').textContent = t(w.map.def.name);
    $('#piano').hidden = !w.flags.has('ladicka');
    $('.nb-btn').hidden = !w.flags.has('sesit');
    const c = w.colorOf();
    if (c !== this.lastColor) {
      this.lastColor = c;
      $<HTMLElement>('.meter i').style.width = `${Math.round(c * 100)}%`;
    }
    $('.meter').hidden = !!w.map.def.colorful;
    this.audio.setSong(w.map.def.music, c);
  }

  // ---- vstup ----

  private command(c: Command): void {
    if (this.state === 'ending' && c === 'interact') return;
    if (this.state !== 'play') return;
    if (c === 'menu') {
      if (this.notebookOpen) this.toggleNotebook(false);
      else this.toggleMenu();
      return;
    }
    if (c === 'notebook') {
      if (this.world?.flags.has('sesit') && !this.menuOpen) this.toggleNotebook();
      return;
    }
    if (this.dialog) {
      this.advanceDialog();
      return;
    }
    if (this.notebookOpen) {
      this.toggleNotebook(false);
      return;
    }
    if (this.menuOpen) return;
    this.world?.interact();
  }

  /** Tón z klávesnice, myši alebo klavíra (MIDI). */
  private note(n: Note, fromMidi: boolean): void {
    const w = this.world;
    if (this.state !== 'play' || !w || !w.flags.has('ladicka') || this.menuOpen) return;
    if (!fromMidi || this.settings.midiSound) this.audio.piano(n);
    this.flashKey(n, 'down', 140);
    this.renderer.playing = 1.2;
    if (this.dialog || this.notebookOpen) return;
    w.playNote(n);
  }

  private toggleNotebook(open = !this.notebookOpen): void {
    this.notebookOpen = open;
    $('#notebook').hidden = !open;
    if (open) this.renderNotebook();
  }

  private toggleMenu(open = !this.menuOpen): void {
    this.menuOpen = open;
    $('#menu').hidden = !open;
    if (open) {
      this.persist();
      $('.resume').focus();
    } else if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  private toggleMute(): void {
    this.audio.setMuted(!this.audio.muted);
    this.settings.muted = this.audio.muted;
    writeSettings(this.store, this.settings);
    this.applyTexts();
  }

  private renderNotebook(): void {
    const w = this.world;
    if (!w) return;
    const list = $('.spells');
    list.innerHTML = '';
    const hidden = w.difficulty === 'master';
    const notes = (cast: Cast, small = false) =>
      `<div class="notes${small ? ' small' : ''}">${castNotes(cast)
        .map((n) => `<b style="--c:${hex(NOTE_COLORS[n])}">${NOTE_NAMES[n]}</b>`)
        .join('')}</div>`;
    for (const id of SPELL_ORDER) {
      if (!w.learned.includes(id)) continue;
      const row = document.createElement('div');
      row.className = 'spell';
      const rev = w.knowsReverse()
        ? `<div class="rev">${t('notebook.reverse')}: ${t(`spell.~${id}`)}</div>${hidden ? '' : notes(`~${id}`, true)}`
        : '';
      row.innerHTML = `<div class="sname">${t(`spell.${id}`)}</div><div>${hidden ? '<div class="notes">? ? ? ?</div>' : notes(id)}${rev}</div>`;
      list.appendChild(row);
    }
    if (!w.learned.length) list.innerHTML = `<p>${t('notebook.empty')}</p>`;
    $('.nb-tip').textContent = hidden ? t('notebook.hidden') : t('notebook.tip');
  }

  // ---- dialógy ----

  private openDialog(key: string, who?: string): void {
    const w = this.world;
    if (!w) return;
    const list = pages(key, who, w.name).map((page, index) => ({ key, page, index }));
    if (this.dialog) {
      this.dialog.queue.push(...list);
      return;
    }
    this.dialog = { queue: list, shown: 0, full: '' };
    this.showPage();
  }

  private showPage(): void {
    const d = this.dialog;
    if (!d) return;
    const cur = d.queue[0];
    if (!cur) {
      this.closeDialog();
      return;
    }
    d.full = cur.page.text;
    d.shown = 0;
    $('#dialog').hidden = false;
    $('#dialog').classList.toggle('narrator', cur.page.narrator);
    $('#dialog .who').textContent = cur.page.who ?? '';
    $('#dialog .text').textContent = '';
    // Príchod Šumu v dielni.
    if (cur.key === 'dilna.grandpa.4' && cur.index === 1) {
      this.audio.noise(1.8);
      this.renderer.shake(1.2);
    }
  }

  private advanceDialog(): void {
    const d = this.dialog;
    if (!d) return;
    if (d.shown < d.full.length) {
      d.shown = d.full.length;
      $('#dialog .text').textContent = d.full;
      return;
    }
    this.audio.blip();
    d.queue.shift();
    this.showPage();
  }

  private closeDialog(): void {
    this.dialog = null;
    $('#dialog').hidden = true;
    this.keyboard.clear();
    this.refreshHud();
    this.persist();
    if (this.pendingEnding) {
      this.pendingEnding = false;
      window.setTimeout(() => this.showEnding(), 900);
    }
  }

  // ---- udalosti sveta ----

  private events(evs: Ev[]): void {
    const w = this.world;
    if (!w) return;
    for (const e of evs) {
      switch (e.type) {
        case 'dialog':
          this.openDialog(e.key, e.who);
          break;
        case 'note':
          if (e.who === 'player') this.renderer.note(w, 'player', e.note, this.diff, true);
          else this.sing(e.who, e.note, e.voice ?? 'voice');
          break;
        case 'learn':
          this.audio.learn();
          this.renderer.sparkle(w.x, w.y - 10, NOTE_COLORS, 28, 50);
          this.toast(t('learned', { spell: t(`spell.${e.spell}`) }), 3000);
          break;
        case 'cast':
          this.audio.cast(!!e.target);
          if (e.target) {
            this.renderer.sparkleAt(w, e.target, [0xffffff, 0xf5d04a, 0x86dcec], 26);
            if (e.cast === 'light') this.renderer.lightFlash();
          } else {
            this.renderer.sparkle(w.x, w.y - 10, [0xc8ccd6], 10, 20);
            this.toast(t('nothing'));
          }
          break;
        case 'tuned':
          this.audio.success();
          this.renderer.sparkleAt(w, e.id, NOTE_COLORS, 36);
          this.toast(t('tuned'));
          break;
        case 'miss':
          this.audio.miss();
          this.toast(t('miss'), 1600);
          break;
        case 'roundWin': {
          const o = w.find(e.id);
          const total = o?.def.kind === 'duel' ? o.def.to - o.def.from + 1 : 0;
          this.audio.success();
          if (e.round < total) this.toast(t('round', { n: e.round + 1, m: total }));
          break;
        }
        case 'duelWin':
          this.audio.bell();
          this.renderer.shake(0.4);
          this.renderer.sparkle(w.x, w.y - 10, NOTE_COLORS, 60, 80);
          break;
        case 'map':
          this.audio.whoosh();
          this.fade();
          break;
        case 'state':
          break;
        case 'listen':
          break;
        case 'answer':
          this.toast(t('yourTurn'), 1200);
          break;
        case 'composeStart':
          this.openDialog('jeskyne.sum.compose', 'sum');
          break;
        case 'composed':
          // Šum zopakuje melódiu.
          e.notes.forEach((n, i) =>
            window.setTimeout(() => this.sing('sum', n, 'echo'), 700 + i * 450),
          );
          break;
        case 'reverseFound':
          this.toast(t('reverse'), 3500);
          break;
        case 'ending':
          this.pendingEnding = true;
          break;
        case 'blocked':
          break;
      }
    }
    if (evs.length) this.refreshHud();
  }

  private sing(who: string, n: Note, voice: Voice): void {
    const w = this.world;
    if (!w) return;
    this.audio.sing(n, voice);
    this.renderer.note(w, who, n, this.diff, false);
    if (this.diff !== 'master') this.flashKey(n, 'lit', 420);
  }

  private fade(): void {
    if (this.fading) return;
    this.fading = true;
    const el = $('#fade');
    el.classList.add('on');
    window.setTimeout(() => {
      el.classList.remove('on');
      this.fading = false;
    }, 260);
  }

  private updatePrompt(): void {
    const w = this.world;
    const el = $('#prompt');
    const p = w?.perf;
    if (!w || !p || this.dialog) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    el.classList.toggle('turn', p.kind === 'answer' || p.kind === 'compose');
    const text = $('.ptext', el);
    const dots = $('.dots', el);
    if (p.kind === 'sing') {
      text.textContent = t('listen');
      dots.innerHTML = '';
    } else if (p.kind === 'answer') {
      text.textContent = t('yourTurn');
      dots.innerHTML = p.expected
        .map((_, i) => `<i class="${i < p.got.length ? 'on' : ''}"></i>`)
        .join('');
    } else {
      text.textContent = t('compose');
      dots.innerHTML = p.got.map(() => '<i class="on"></i>').join('');
    }
  }

  private persist(): void {
    if (this.world && this.state === 'play') writeGame(this.store, this.world.snapshot());
  }

  // ---- slučka ----

  private tick(dt: number): void {
    const w = this.world;
    if (!w || this.state === 'title') return;
    // Písací stroj v dialógu.
    const d = this.dialog;
    if (d && d.shown < d.full.length) {
      d.shown = Math.min(d.full.length, d.shown + dt * 55);
      $('#dialog .text').textContent = d.full.slice(0, Math.floor(d.shown));
    }
    const paused =
      !!this.dialog || this.notebookOpen || this.menuOpen || this.state !== 'play' || this.fading;
    if (!paused) {
      w.update(dt, this.keyboard.move());
      this.events(w.drain());
    }
    this.renderer.update(w, dt, this.diff);
    this.updatePrompt();
    this.saveTimer += dt;
    if (this.saveTimer > 4) {
      this.saveTimer = 0;
      this.persist();
    }
  }
}

async function boot(): Promise<void> {
  const app = new Application();
  await app.init({
    background: '#1d1828',
    resizeTo: window,
    antialias: false,
    autoDensity: true,
    resolution: 1,
  });
  $('#game').appendChild(app.canvas);
  try {
    await document.fonts.load('16px "Pixelify Sans"');
  } catch {
    // písmo sa načíta neskôr
  }
  const game = new Game(app);
  // Ladenie: v dev režime je hra dostupná v konzole (teleport, príznaky).
  if (import.meta.env.DEV) (window as unknown as { game: Game }).game = game;
}

void boot();
