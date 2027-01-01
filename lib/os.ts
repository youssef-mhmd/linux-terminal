// Coordinate the desktop windows, the running shell, and the active lesson.
// Components read it through useOS() and redraw whenever something calls changed().
import { useSyncExternalStore } from 'react';
import { Course, type Taught } from './course';
import type { Shell, FsNode, RunEvent } from './shell';
import { Term } from './term';

export type App = 'lessons' | 'terminal' | 'files' | 'manual' | 'monitor' | 'editor' | 'browser';
export type Box = { left: number; top: number; width: number; height: number };
export type Win = { app: App; z: number; min: boolean; max: boolean; snap?: Snap; box?: Box }; // box: where the user dragged it
export type Snap = 'left' | 'right' | 'tl' | 'tr' | 'bl' | 'br';
export const HOME = '/home/user';
export const SCALES = [75, 85, 100, 115, 125] as const;
export type Scale = (typeof SCALES)[number];
export const asScale = (v: unknown): Scale => (SCALES as readonly number[]).includes(v as number) ? v as Scale : 100;

const load = (k: string) => { try { return JSON.parse(localStorage.getItem('desk-' + k) ?? 'null'); } catch { return null; } };
const keep = (k: string, v: unknown) => { try { localStorage.setItem('desk-' + k, JSON.stringify(v)); } catch { /* storage may be blocked */ } };

class OS {
  wins: Win[] = [];
  ghost: Snap | 'max' | null = null; // where the window being dragged would snap
  dock = load('dock') !== false;
  private line = '';
  private guideListeners = new Set<() => void>();
  folder = HOME; file = ''; asRoot = false; vim = false; page = ''; frozen = false;
  fresh = new Set<FsNode>();       // files the last command touched
  readonly course = new Course(load('done'));
  lesson: Taught | null = null;
  step = 0;
  screen: 'on' | 'panic' | 'boot' = 'on';
  scale: Scale = asScale(load('scale'));
  small = false;
  term: Term;
  private free: Shell; private top = 1; private version = 0; private subs = new Set<() => void>(); private started = 0;
  private host = 'linux'; private base = 0; // which computer the terminal is on, and how deep the lesson began

  constructor() {
    this.term = new Term({
      saved: load('shell'),
      typing: line => this.explain(line),
      ran: e => this.ran(e),
      io: {
        open: (app, path, root) => { this.vim = app === 'vim'; this.asRoot = !!root; this.show(this.vim ? 'editor' : app as App, path); }, exit: () => this.close('terminal'),
        panic: () => { this.screen = 'panic'; this.changed(); }, reboot: () => this.boot()
      }
    });
    this.free = this.term.shell;
    this.applyScale();
    this.syncScreen();
    addEventListener('resize', () => { this.syncScreen(); for (const w of this.wins) if (w.box) w.box = this.clamp(w.box); this.changed(); });
    if (!this.small) this.open('files');
    if (load('lessons') !== false) this.open('lessons');
    this.open('terminal');
  }

  // ----- telling React -----
  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  snapshot = () => this.version;
  changed() { this.version++; this.subs.forEach(f => f()); }

  get sh() { return this.term.shell; }
  get focused() { return this.wins.filter(w => !w.min).sort((a, b) => b.z - a.z)[0]?.app; }
  win(app: App) { return this.wins.find(w => w.app === app); }
  get factor() { return this.scale / 100; }
  get viewW() { return innerWidth / this.factor; }
  get viewH() { return innerHeight / this.factor; }
  toView(n: number) { return n / this.factor; }
  private applyScale() {
    const root = document.documentElement;
    root.style.setProperty('--scale', String(this.factor));
    root.setAttribute('data-scale', String(this.scale));
  }
  private syncScreen() { this.small = this.viewW <= 820; }
  setScale(v: unknown) {
    this.scale = asScale(v);
    keep('scale', this.scale);
    this.applyScale();
    this.syncScreen();
    for (const w of this.wins) if (w.box) w.box = this.clamp(w.box);
    this.changed();
  }

  // ----- windows -----
  // Every app opens in its own starting place, set in styles/desktop.css. Dragging or resizing gives it a box of
  // its own until it is closed or the windows are tidied.
  tidy() { for (const w of this.wins) { delete w.box; delete w.snap; w.max = false; } this.changed(); }
  // Keep at least part of the title bar on screen, so a window can always be grabbed again.
  private clamp(b: Box): Box {
    const width = Math.min(Math.max(300, b.width), this.viewW), height = Math.min(Math.max(200, b.height), this.viewH - 36);
    return { width, height, left: Math.min(this.viewW - 120, Math.max(120 - width, b.left)), top: Math.min(this.viewH - 44, Math.max(36, b.top)) };
  }
  place(app: App, b: Box) { this.update(app, { box: this.clamp(b), snap: undefined, max: false }); }
  // Which part of the screen the pointer is asking for. Over the dock counts as the left edge.
  aim(x: number, y: number) {
    const left = x < (this.dock ? 84 : 20), right = x > this.viewW - 20, h = this.viewH - 36, v = y < 36 + h / 4 ? 't' : y > 36 + h * 3 / 4 ? 'b' : '';
    this.ghost = left || right ? v ? `${v}${left ? 'l' : 'r'}` as Snap : left ? 'left' : 'right' : y < 44 ? 'max' : null;
  }
  // Let go: take the previewed place, and remember the old size for when it is pulled away again.
  settle(app: App, old: Box | undefined, cancel = false) {
    const g = this.ghost; this.ghost = null;
    if (g && !cancel) this.update(app, { box: old, max: g === 'max', snap: g === 'max' ? undefined : g }); else this.changed();
  }
  toggleDock() { this.dock = !this.dock; keep('dock', this.dock); this.changed(); }
  open(app: App) {
    const w = this.win(app);
    if (w) { w.min = false; w.z = ++this.top; } else this.wins = [...this.wins, { app, z: ++this.top, min: false, max: false }];
    if (app === 'lessons') keep('lessons', true);
    if (app === 'lessons' && !this.lesson) this.start(this.course.resume().id);
    this.changed();
  }
  show(app: App, path = '') {
    if (app === 'files') this.folder = path || HOME;
    if (app === 'editor') this.file = path;
    if (app === 'browser') { this.page = path; this.frozen = false; }
    this.open(app);
  }
  // From the dock. These two are started by a command, so show it being typed.
  launch(app: App) {
    if (!this.win(app) && app === 'browser') this.type('firefox', true);
    else if (!this.win(app) && app === 'editor') this.type('nano ~/Documents/notes.txt', true);
    else this.open(app);
  }
  focus(app: App) { const w = this.win(app); if (w && w.z !== this.top) { w.z = ++this.top; this.changed(); } }
  close(app: App) {
    this.wins = this.wins.filter(w => w.app !== app);
    if (app === 'browser') this.sh.procs = this.sh.procs.filter(p => !p.c.includes('firefox-bin'));
    if (app === 'lessons') { keep('lessons', false); this.leave(); }
    this.changed();
  }
  update(app: App, p: Partial<Win>) { const w = this.win(app); if (w) { Object.assign(w, p); this.changed(); } }

  // ----- terminal -----
  // Only the guide needs to render on every keystroke.
  subscribeGuide = (listener: () => void) => {
    this.guideListeners.add(listener);
    return () => { this.guideListeners.delete(listener); };
  };
  guideLine = () => this.line;
  private explain(line: string) {
    this.line = line.trim() ? line : '';
    this.guideListeners.forEach(listener => listener());
  }
  // Show a command at the prompt, ready for Enter. With go, run it straight away.
  type(line: string, go = false) { this.open('terminal'); if (go) { this.explain(line); void this.term.submit(line); } else this.term.fill(line); }
  // Run a lesson's example, from the home folder. Examples never count as doing the task yourself.
  private demo = false;
  async tryIt(lines: string) {
    this.open('terminal'); this.term.closePage(); if (this.term.busy) return;
    this.demo = true;
    try {
      while (this.sh.back.length > this.base) await this.term.submit('exit');
      if (this.sh.back.length < this.base) await this.term.submit('ssh web01');
      if (this.sh.cwd !== HOME) await this.term.submit('cd ~'); for (const l of lines.split('\n')) await this.term.submit(l);
    } finally { this.demo = false; }
    this.term.input.focus({ preventScroll: true });
  }
  private ran(e: RunEvent) {
    this.explain(e.line);
    this.folder = this.sh.get(this.folder)?.t === 'd' ? this.folder : HOME;
    // On another computer now: its files are different ones.
    if (this.sh.host !== this.host) { this.host = this.sh.host; this.folder = this.sh.cwd; this.wins = this.wins.filter(w => w.app !== 'editor'); }
    if (e.cmds.some(c => c.name === 'cd' && !c.code)) this.folder = this.sh.cwd;
    this.markFresh(); this.after(e);
  }
  private after(e: RunEvent) {
    if (this.win('browser') && !this.sh.procs.some(p => p.c.includes('firefox-bin'))) this.wins = this.wins.filter(w => w.app !== 'browser');
    if (this.sh === this.free) keep('shell', this.free.save());
    const l = this.lesson;
    if (l && !this.demo && this.step < l.tasks.length && l.tasks[this.step].ok(e)) {
      this.step++;
      if (this.step === l.tasks.length) {
        this.course.done.add(l.id);
        keep('done', [...this.course.done]);
      }
    }
    this.changed();
  }
  private markFresh() {
    const since = this.started; this.fresh = new Set(); this.started = Date.now();
    const go = (n: FsNode) => { if (n.mt > since) this.fresh.add(n); if (n.t === 'd') Object.values(n.c).forEach(go); };
    const h = this.sh.get(HOME); if (h) go(h);
  }
  // Returns an error message, or nothing when it worked.
  save(path: string, text: string) {
    try { this.sh.write(path, text, false, this.asRoot); } catch (e) { return String(e); }
    this.markFresh(); this.after({ line: '', text: '', code: 0, cmds: [], sh: this.sh, saved: path });
  }

  // ----- lessons -----
  start(id: string) {
    this.lesson = this.course.select(id);
    this.step = 0;
    this.wins = this.wins.filter(w => w.app !== 'browser' && w.app !== 'editor');
    const sh = this.term.make(); this.lesson.setup?.(sh); this.base = sh.back.length;
    this.swap(sh, this.base ? `You are logged in to ${sh.host}, a server.` : 'Fresh files for this lesson.');
    if (this.lesson.firefox) {
      sh.procs.push({ pid: 4512, u: 'user', cpu: 3.2, mem: 4.5, c: '/usr/lib/firefox/firefox-bin' });
      this.show('browser', HOME + '/projects/website/index.html'); this.frozen = this.lesson.firefox === 2; this.focus('terminal');
    }
    this.changed();
  }
  leave() { if (this.lesson) { this.lesson = null; this.base = 0; this.swap(this.free, 'Free practice. Type help to see every command.'); } }
  private swap(sh: Shell, hello: string) {
    this.term.use(sh, hello);
    this.explain('');
    this.host = sh.host;
    this.folder = sh.cwd;
    this.fresh = new Set();
    this.started = Date.now();
  }

  // ----- power -----
  reset() {
    if (this.lesson) this.start(this.lesson.id);
    else { this.free = this.term.make(); keep('shell', null); this.swap(this.free, 'All files are back to how they started.'); this.wins = this.wins.filter(w => w.app !== 'browser' && w.app !== 'editor'); }
    this.changed();
  }
  boot(wipe = false) {
    this.screen = 'boot'; this.changed();
    setTimeout(() => { this.screen = 'on'; if (wipe) this.reset(); this.open('terminal'); this.term.input.focus(); }, 1600);
  }
}

export const os = new OS();
export function useOS() { useSyncExternalStore(os.subscribe, os.snapshot, os.snapshot); return os; }
