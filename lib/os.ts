// The whole computer in one place: windows, the running shell, and lesson progress.
// Components read it through useOS() and redraw whenever something calls changed().
import { useSyncExternalStore } from 'react';
import { CHAPTERS, type Lesson } from './lessons';
import { PART2 } from './part2';
import { Shell, type FsNode, type RunEvent } from './shell';
import { TEACH, type Question, type Step } from './teach';
import { Term } from './term';

export type App = 'lessons' | 'terminal' | 'files' | 'manual' | 'monitor' | 'editor' | 'browser';
export type Box = { left: number; top: number; width: number; height: number };
export type Win = { app: App; z: number; min: boolean; max: boolean; snap?: Snap; box?: Box }; // box: where the user dragged it
export type Snap = 'left' | 'right' | 'tl' | 'tr' | 'bl' | 'br';
export const HOME = '/home/user';
export type Taught = Lesson & { chapter: string; part: 1 | 2; steps: Step[]; quiz: Question };
const taught = (part: 1 | 2, chapters: typeof CHAPTERS): Taught[] => chapters.flatMap(([chapter, ls]) => ls.map(l => ({ ...TEACH[l.id], ...l, chapter, part }) as Taught));
export const PARTS = { 1: taught(1, CHAPTERS), 2: taught(2, PART2) }, LESSONS = [...PARTS[1], ...PARTS[2]];

const load = (k: string) => { try { return JSON.parse(localStorage.getItem('desk-' + k) ?? 'null'); } catch { return null; } };
const keep = (k: string, v: unknown) => { try { localStorage.setItem('desk-' + k, JSON.stringify(v)); } catch { /* storage may be blocked */ } };

class OS {
  wins: Win[] = [];
  ghost: Snap | 'max' | null = null; // where the window being dragged would snap
  dock = load('dock') !== false;
  line = '';                       // what the terminal explains right now
  folder = HOME; file = ''; asRoot = false; vim = false; page = ''; frozen = false;
  fresh = new Set<FsNode>();       // files the last command touched
  lesson: (typeof LESSONS)[number] | null = null;
  step = 0; done = new Set<string>(load('done') ?? []);
  screen: 'on' | 'panic' | 'boot' = 'on';
  small = matchMedia('(max-width: 820px)').matches;
  term: Term;
  private free: Shell; private top = 1; private version = 0; private subs = new Set<() => void>(); private started = 0;
  private host = 'linux'; private base = 0; // which computer the terminal is on, and how deep the lesson began

  constructor() {
    this.term = new Term({
      saved: load('shell'),
      typing: v => { if (v.trim()) { this.line = v; this.changed(); } },
      ran: e => this.ran(e),
      io: {
        open: (app, path, root) => { this.vim = app === 'vim'; this.asRoot = !!root; this.show(this.vim ? 'editor' : app as App, path); }, exit: () => this.close('terminal'),
        panic: () => { this.screen = 'panic'; this.changed(); }, reboot: () => this.boot()
      }
    });
    this.free = this.term.shell;
    matchMedia('(max-width: 820px)').addEventListener('change', e => { this.small = e.matches; this.changed(); });
    addEventListener('resize', () => { for (const w of this.wins) if (w.box) w.box = this.clamp(w.box); this.changed(); });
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
  // ----- progress. Part 2 opens when every lesson of Part 1 is done -----
  count(part: 1 | 2) { return PARTS[part].filter(l => this.done.has(l.id)).length; }
  get unlocked() { return this.count(1) === PARTS[1].length; }
  get todo() { return (this.unlocked ? LESSONS : PARTS[1]).find(l => !this.done.has(l.id)); }
  win(app: App) { return this.wins.find(w => w.app === app); }

  // ----- windows -----
  // Every app opens in its own starting place, set in globals.css. Dragging or resizing gives it a box of
  // its own until it is closed or the windows are tidied.
  tidy() { for (const w of this.wins) { delete w.box; delete w.snap; w.max = false; } this.changed(); }
  // Keep at least part of the title bar on screen, so a window can always be grabbed again.
  private clamp(b: Box): Box {
    const width = Math.min(Math.max(300, b.width), innerWidth), height = Math.min(Math.max(200, b.height), innerHeight - 36);
    return { width, height, left: Math.min(innerWidth - 120, Math.max(120 - width, b.left)), top: Math.min(innerHeight - 44, Math.max(36, b.top)) };
  }
  place(app: App, b: Box) { this.update(app, { box: this.clamp(b), snap: undefined, max: false }); }
  // Which part of the screen the pointer is asking for. Over the dock counts as the left edge.
  aim(x: number, y: number) {
    const left = x < (this.dock ? 84 : 20), right = x > innerWidth - 20, h = innerHeight - 36, v = y < 36 + h / 4 ? 't' : y > 36 + h * 3 / 4 ? 'b' : '';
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
    if (app === 'lessons' && !this.lesson) this.start(this.todo?.id ?? LESSONS[0].id);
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
  // Show a command at the prompt, ready for Enter. With go, run it straight away.
  type(line: string, go = false) { this.open('terminal'); if (go) { this.line = line; void this.term.submit(line); } else this.term.fill(line); }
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
    this.line = e.line; this.folder = this.sh.get(this.folder)?.t === 'd' ? this.folder : HOME;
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
      if (this.step === l.tasks.length) { this.done.add(l.id); keep('done', [...this.done]); }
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
    const l = LESSONS.find(x => x.id === id) ?? LESSONS[0]; this.lesson = l.part === 2 && !this.unlocked ? this.todo! : l; this.step = 0; this.wins = this.wins.filter(w => w.app !== 'browser' && w.app !== 'editor');
    const sh = this.term.make(); this.lesson.setup?.(sh); this.base = sh.back.length;
    this.swap(sh, this.base ? `You are logged in to ${sh.host}, a server.` : 'Fresh files for this lesson.'); this.line = '';
    if (this.lesson.firefox) {
      sh.procs.push({ pid: 4512, u: 'user', cpu: 3.2, mem: 4.5, c: '/usr/lib/firefox/firefox-bin' });
      this.show('browser', HOME + '/projects/website/index.html'); this.frozen = this.lesson.firefox === 2; this.focus('terminal');
    }
    this.changed();
  }
  leave() { if (this.lesson) { this.lesson = null; this.base = 0; this.swap(this.free, 'Free practice. Type help to see every command.'); } }
  private swap(sh: Shell, hello: string) { this.term.use(sh, hello); this.host = sh.host; this.folder = this.sh.cwd; this.fresh = new Set(); this.started = Date.now(); }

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

// What an example prints, worked out in a spare shell that nobody sees.
export async function sample(lines: string, setup?: (sh: Shell) => void) {
  const io = { write() {}, ask: async () => null, sleep: async () => {}, page: async () => {}, clear() {}, exit() {} }, sh = new Shell(io); setup?.(sh); let out = '';
  for (const l of lines.split('\n')) { out += `$ ${l}\n`; out += (await sh.run(l)).text; }
  return out.trimEnd();
}

export const os = new OS();
export function useOS() { useSyncExternalStore(os.subscribe, os.snapshot, os.snapshot); return os; }
