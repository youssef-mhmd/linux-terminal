// A small simulated Linux shell. No DOM in here, so it can be tested in Node.
// Everything lives in memory: nothing it does can touch a real computer.
import { DOCS } from './docs.js';
import { MORE, parse } from './parse.js';
import { pro, proNames, seedServer } from './pro.js';

const HOME = '/home/user', INT = { interrupted: true }, STOP = { stopped: true };
const enc = new TextEncoder(), size = s => enc.encode(s).length, nsize = n => n.big ?? size(n.d ?? '');
const dir = (c = {}, m = 0o755, o = 'user') => ({ t: 'd', c, m, o, mt: Date.now() });
const file = (d = '', m = 0o644, o = 'user') => ({ t: 'f', d, m, o, mt: Date.now() });
const lines = s => s === '' ? [] : s.replace(/\n$/, '').split('\n');
const dim = s => `\x1b[2m${s}\x1b[0m`, blue = s => `\x1b[34m${s}\x1b[0m`, red = s => `\x1b[31m${s}\x1b[0m`;
const strip = s => s.replace(/\x1b\[\d+m/g, '');
const E = { no: 'No such file or directory', perm: 'Permission denied', full: 'No space left on device', isd: 'Is a directory', notd: 'Not a directory' };

function seed() {
  const log = [];
  ['INFO server started', 'INFO GET /index.html 200', 'ERROR database timeout', 'INFO GET /about.html 200', 'WARN disk usage at 81%',
   'ERROR database timeout', 'INFO GET /index.html 200', 'ERROR file not found: logo.png', 'INFO GET /contact.html 200',
   'WARN slow request: 2.4s', 'ERROR database timeout', 'INFO GET /index.html 200'].forEach((l, i) => log.push(`20:${String(15 + i).padStart(2, '0')} ${l}`));
  const js = ["const canvas = document.getElementById('game');", "const ctx = canvas.getContext('2d');", 'let score = 0;', 'let x = 10;', 'let y = 10;', '',
    'function init() {', '  console.log("Game started");', '  loop();', '}', '', 'function drawPlayer() {', "  ctx.fillStyle = 'teal';", '  ctx.fillRect(x, y, 20, 20);', '}', '',
    'function movePlayer() {', '  x = x + 1;', '  if (x > canvas.width) x = 0;', '}', '', 'function drawScore() {', "  ctx.fillText('Score: ' + score, 10, 20);", '}', '',
    '// TODO: add enemies', '', 'function loop() {', '  ctx.clearRect(0, 0, canvas.width, canvas.height);', '  movePlayer();', '  drawPlayer();', '  drawScore();', '  requestAnimationFrame(loop);', '}', '', 'init();'].join('\n') + '\n';
  const home = dir({
    '.bashrc': file('# Settings loaded each time a terminal opens\nalias ll="ls -l"\n'),
    Documents: dir({ 'notes.txt': file('Linux notes\n- Tab completes names\n- Ctrl+C stops a command\n'), 'todo.txt': file('buy milk\nlearn pipes\ncall Sara\n'), 'Nabil_Notes.txt': file('Meeting moved to Sunday\n') }),
    projects: dir({ website: dir({ 'index.html': file('<link rel="stylesheet" href="style.css">\n<h1>My website</h1>\n<p>Edit style.css with nano and watch this page change.</p>\n<canvas id="game"></canvas>\n<script src="main.js"></script>\n'), 'style.css': file('body {\n  margin: 24px;\n  font-family: sans-serif;\n  background: lightblue;\n}\n\ncanvas {\n  background: white;\n}\n'), 'main.js': file(js) }) }),
    Desktop: dir({ 'readme.txt': file('Welcome!\n\nThis desktop and the terminal share the same files.\nTry this in the terminal:\n\n  touch Desktop/hello.txt\n\nThen look at the desktop.\n') }),
    empty_folder: dir(),
    'names.txt': file('Mohamed\nSara\nAhmed\nMohamed\n'),
    'emails.txt': file(['ahmed', 'ali', 'omar', 'sara', 'mona', 'youssef', 'nour', 'Sifo_nd', 'x_sifo'].map(n => n + '@gmail.com\n').join('')),
    'file1.txt': file('Hello World\nHow are you\n'), 'file2.txt': file('Hello World\n***** START *****\n'),
    'numbers.txt': file(Array.from({ length: 100 }, (_, i) => i + 1 + '\n').join('')),
    'old_file.txt': file('nobody needs this any more\n'), 'server.log': file(log.join('\n') + '\n'),
    'script.sh': file('#!/bin/bash\necho "Hello from a script!"\necho "Today is:"\ndate\n'), 'secret.txt': file('the password is: penguin\n')
  });
  const bin = {}; for (const n of Object.keys(CMDS)) if (!BUILTIN.has(n) && !PKG[n]) bin[n] = file('(program)', 0o755, 'root');
  const r = (c, m) => dir(c, m, 'root'), rf = (d, m) => file(d, m, 'root');
  return r({
    bin: r({ bash: rf('(program)', 0o755), sh: rf('(program)', 0o755) }), home: r({ user: home }),
    etc: r({ hostname: rf('linux\n'), 'os-release': rf('NAME="Practice Linux"\nVERSION="1.0"\n'), passwd: rf('root:x:0:0:root:/root:/bin/bash\nuser:x:1000:1000:user:/home/user:/bin/bash\n'), shadow: rf('(encrypted passwords)\n', 0o600) }),
    root: r({}, 0o700), tmp: r({}, 0o777), usr: r({ bin: r(bin) }),
    mnt: r({ usb: r({}) }), var: r({ spool: r({ cron: r({}) }), log: r({ syslog: rf('Dec 31 20:15:01 linux systemd[1]: Started session 1 of user user.\nDec 31 20:15:04 linux kernel: usb 1-1: new device found\n') }) })
  });
}
const procs0 = () => [
  { pid: 1, u: 'root', cpu: 0.0, mem: 0.1, c: '/sbin/init' }, { pid: 812, u: 'root', cpu: 0.0, mem: 0.2, c: '/usr/sbin/sshd' },
  { pid: 1450, u: 'user', cpu: 0.0, mem: 0.1, c: 'bash' }, { pid: 1201, u: 'user', cpu: 1.4, mem: 2.6, c: 'desktop-shell' },
  { pid: 4633, u: 'user', cpu: 97.4, mem: 1.8, c: 'python3 runaway.py' }];

// ---------- parsing ----------
const OPS = ['2>&1', '&&', '||', ';;', '>>', '2>', '&>', '|', ';', '&', '>', '<'];
// Position just after the bracket that closes the one at i.
const closing = (s, i) => { let d = 0; for (let j = i; j < s.length; j++) { if (s[j] === '(') d++; if (s[j] === ')' && !--d) return j + 1; } return s.length; };
function tokenize(src) {
  const out = []; let i = 0, open = null;
  while (i < src.length) {
    if (src[i] === '\n') { out.push({ op: '\n', raw: '\n' }); i++; continue; }
    if (/\s/.test(src[i])) { i++; continue; } if (src.startsWith('\\\n', i)) { i += 2; continue; }
    if (src[i] === '#') { while (i < src.length && src[i] !== '\n') i++; continue; }
    const op = OPS.find(o => src.startsWith(o, i));
    if (op) { out.push({ op, raw: op }); i += op.length; continue; }
    const start = i, w = []; let cur = '';
    const push = () => { if (cur) w.push({ s: cur, q: 0 }); cur = ''; };
    while (i < src.length && !/[\s|&;<>]/.test(src[i])) {
      const ch = src[i];
      if (ch === '\\') { push(); w.push({ s: src[i + 1] || '', q: 1 }); i += 2; }
      else if (ch === "'" || ch === '"') {
        push(); let s = ''; i++;
        while (i < src.length && src[i] !== ch) {
          if (ch === '"' && src[i] === '\\' && /["\\$`]/.test(src[i + 1] || '')) { if (src[i + 1] === '$') s += '\u0001'; else s += src[i + 1]; i += 2; }
          else if (ch === '"' && src.startsWith('$(', i)) { const j = closing(src, i + 1); s += src.slice(i, j); i = j; }
          else s += src[i++];
        }
        if (i >= src.length) open = ch; i++;
        w.push({ s, q: ch === "'" ? 1 : 2 });
      } else if (src.startsWith('$(', i)) {
        const j = closing(src, i + 1); cur += src.slice(i, j); i = j;
      } else cur += src[i++];
    }
    push(); out.push({ w, raw: src.slice(start, i) });
  }
  return { toks: out, open };
}
const globRe = (p, i) => {
  let r = ''; for (let k = 0; k < p.length; k++) {
    const c = p[k];
    if (c === '\\') r += (p[++k] || '').replace(/[^\w]/g, '\\$&');
    else if (c === '*') r += '.*'; else if (c === '?') r += '.';
    else if (c === '[' && p.indexOf(']', k + 2) > 0) { const j = p.indexOf(']', k + 2); r += '[' + p.slice(k + 1, j).replace(/^!/, '^').replace(/\\/g, '\\\\') + ']'; k = j; }
    else r += c.replace(/[^\w]/g, '\\$&');
  }
  return new RegExp('^' + r + '$', i ? 'is' : 's');
};
const LONG = { all: 'a', recursive: 'r', force: 'f', interactive: 'i', verbose: 'v', parents: 'p', 'human-readable': 'h', 'ignore-case': 'i', count: 'c', reverse: 'r', unique: 'u', lines: 'n', summarize: 's', 'line-number': 'n' };
// getopt-like. spec 'ln:' means -l is a switch and -n takes a value.
function opts(ctx, spec) {
  const f = {}, a = []; let end = false; const v = ctx.args.slice();
  while (v.length) {
    const x = v.shift();
    if (end || x === '-' || x[0] !== '-') { a.push(x); continue; }
    if (x === '--') { end = true; continue; }
    if (x.startsWith('--')) {
      const [n, val] = x.slice(2).split('='), l = LONG[n];
      if (!l || !spec.includes(l)) { if (n === 'no-preserve-root') { f.npr = 1; continue; } throw `${ctx.name}: unrecognized option '${x}'`; }
      f[l] = spec[spec.indexOf(l) + 1] === ':' ? val ?? v.shift() : 1; continue;
    }
    if (/^-\d+$/.test(x) && spec.includes('n:')) { f.n = x.slice(1); continue; }
    for (let i = 1; i < x.length; i++) {
      const c = x[i], k = spec.indexOf(c);
      if (k < 0 || c === ':') throw `${ctx.name}: invalid option -- '${c}'`;
      if (spec[k + 1] === ':') { f[c] = x.slice(i + 1) || v.shift(); if (f[c] === undefined) throw `${ctx.name}: option requires an argument -- '${c}'`; break; }
      f[c] = 1;
    }
  }
  return { f, a };
}

// ---------- the shell ----------
class Shell {
  constructor(io, saved) {
    this.io = io; this.reset();
    if (saved?.hosts) Object.assign(this, { hosts: saved.hosts, trusted: saved.trusted, users: saved.users });
    if (saved?.fs?.c) Object.assign(this, { fs: saved.fs, mounts: saved.mounts || {}, cwd: saved.cwd, alias: saved.alias, hist: saved.hist, pkgs: new Set(saved.pkgs) });
  }
  reset() { this.fs = seed(); this.host = 'linux'; this.back = []; this.hosts = { web01: seedServer(kit) }; this.trusted = []; this.users = { root: ['root'], user: ['user', 'sudo'] }; this.disk = { size: 468, base: 112 }; this.journal = []; this.usb = dir({ 'holiday.jpg': file('(picture)\n'), 'thesis.txt': file('Chapter one\n') }); this.mounts = {}; this.fns = {}; this.pos = ['bash']; this.jobs = [];
    this.services = { ssh: { on: true, boot: true, d: 'OpenBSD Secure Shell server' }, cron: { on: true, boot: true, d: 'Regular background program processing daemon' } }; this.cwd = HOME; this.prev = HOME; this.alias = { ll: 'ls -l' }; this.hist = []; this.vars = { HOME, USER: 'user', SHELL: '/bin/bash', PATH: '/usr/bin:/bin' }; this.pkgs = new Set(); this.procs = procs0(); this.pid = 5200; this.code = 0; this.depth = 0; }
  save() { const l = this.back[0] || this, h = { ...this.hosts }; if (this.back.length) h[this.host] = this.machine(); return { fs: l.fs, mounts: l.mounts, cwd: l.cwd, users: l.users, hosts: h, trusted: this.trusted, alias: this.alias, hist: this.hist.slice(-200), pkgs: [...this.pkgs] }; }
  // ----- other computers: ssh swaps in everything that belongs to that machine -----
  machine() { return Object.fromEntries(['host', 'fs', 'cwd', 'procs', 'services', 'users', 'disk', 'journal', 'mounts'].map(k => [k, this[k]])); }
  enter(h) { this.back.push(this.machine()); Object.assign(this, this.hosts[h]); }
  leave() { this.hosts[this.host] = this.machine(); Object.assign(this, this.back.pop()); }
  // The state of a machine, wherever we are now.
  at(h) { return h === this.host ? this.machine() : this.back.find(b => b.host === h) || this.hosts[h]; }
  on(h, f) { if (h === this.host) return f(); const here = this.machine(), away = this.at(h); Object.assign(this, away); try { return f(); } finally { Object.assign(away, this.machine()); Object.assign(this, here); } }
  used() { let t = 0; walk(this.fs, '', n => { t += n.big || 0; }); return Math.min(this.disk.size, this.disk.base + t / 1e9); }
  traffic(p) { const n = this.get(p), d = new Date(); if (n && /access/.test(p)) n.d += `198.51.100.${d.getSeconds()} - - [${p2(d.getDate())}/${MON[d.getMonth()]}/${d.getFullYear()}:${d.toTimeString().slice(0, 8)} +0200] "GET /index.html HTTP/1.1" 200 512\n`; }
  log(u, m) { this.journal.push({ t: Date.now(), u, m }); }
  // Lessons place their own files with this.
  put(p, d, o = {}) { const { d: parent, n } = this.up(p); let q = parent; if (!q) { q = this.fs; for (const s of p.split('/').slice(1, -1)) { q = q.c[s] ||= { ...dir(), o: o.o || 'user' }; } } q.c[n] = { ...(d === null ? dir() : file(d)), ...o }; }
  get prompt() { return this.cwd === HOME ? '~' : this.cwd.startsWith(HOME + '/') ? '~' + this.cwd.slice(HOME.length) : this.cwd; }
  abs(p) { const o = []; for (const s of (p[0] === '/' ? p : this.cwd + '/' + p).split('/')) if (s === '..') o.pop(); else if (s && s !== '.') o.push(s); return '/' + o.join('/'); }
  // Follows shortcuts (symbolic links) unless raw is set, which stops at the link itself.
  get(p, raw, hops = 0) {
    let n = this.fs, at = ''; const segs = this.abs(p).split('/').filter(Boolean);
    for (const [i, s] of segs.entries()) {
      if (n?.t !== 'd' || !Object.hasOwn(n.c, s)) return null; n = n.c[s];
      if (n.t === 'l' && !(raw && i === segs.length - 1)) { if (hops > 8) return null; n = this.get(n.d[0] === '/' ? n.d : (at || '/') + '/' + n.d, false, hops + 1); if (!n) return null; }
      at += '/' + s;
    }
    return n;
  }
  up(p) { const a = this.abs(p), i = a.lastIndexOf('/'); return { d: this.get(a.slice(0, i) || '/'), n: a.slice(i + 1), a }; }
  can(n, bit, root) { return root || !!((n.o === 'user' ? n.m >> 6 : this.users.user.includes(n.g || n.o) ? n.m >> 3 : n.m) & bit); }
  read(p, ctx) {
    const n = this.get(p); if (!n) throw `${ctx.name}: ${p}: ${E.no}`;
    if (n.t === 'd') throw `${ctx.name}: ${p}: ${E.isd}`; if (!this.can(n, 4, ctx.root)) throw `${ctx.name}: ${p}: ${E.perm}`; return n.d;
  }
  write(p, data, app, root) {
    const n = this.get(p);
    if (n) { if (n.t === 'd') throw `${p}: ${E.isd}`; if (!this.can(n, 2, root)) throw `${p}: ${E.perm}`; if (data && this.used() >= this.disk.size) throw `${p}: ${E.full}`; if (!app) { delete n.big; delete n.z; } n.d = app ? n.d + data : data; n.mt = Date.now(); return; }
    const { d, n: name } = this.up(p); if (!d || p.endsWith('/')) throw `${p}: ${E.no}`; if (d.t !== 'd') throw `${p}: ${E.notd}`; if (!this.can(d, 2, root)) throw `${p}: ${E.perm}`;
    if (data && this.used() >= this.disk.size) throw `${p}: ${E.full}`; d.c[name] = file(data, 0o644, root ? 'root' : 'user'); d.mt = Date.now();
  }
  glob(p) {
    const abs = p[0] === '/', segs = p.split('/').filter((s, i) => s || i > 0);
    let res = [abs ? '/' : ''];
    segs.forEach(s => {
      const next = [];
      for (const b of res) {
        const n = this.get(b || '.'); if (n?.t !== 'd') continue; const j = b && !b.endsWith('/') ? b + '/' : b;
        if (!/[*?[]/.test(s.replace(/\\./g, ''))) { const lit = s.replace(/\\(.)/g, '$1'); if (!lit || this.get(j + lit)) next.push(j + lit + (lit ? '' : '')); }
        else { const re = globRe(s); for (const k of Object.keys(n.c).sort(cmp)) if (re.test(k) && (k[0] !== '.' || s[0] === '.')) next.push(j + k); }
      }
      res = next;
    });
    return res;
  }
  param(k) {
    const val = x => x === '?' ? this.code : x === '$' ? 1450 : x === '#' ? this.pos.length - 1 : x === '@' || x === '*' ? this.pos.slice(1).join(' ') : /^\d+$/.test(x) ? this.pos[x] ?? '' : x === 'PWD' ? this.cwd : x === 'RANDOM' ? Math.floor(Math.random() * 32768) : this.vars[x] ?? '';
    if (/^#\w/.test(k)) return String(val(k.slice(1))).length; const m = /^(\w+|[?#@*$])(?:(:-|%%|%|##|#)([^]*))?$/.exec(k); if (!m) throw `\${${k}}: bad substitution`;
    const v = String(val(m[1])); if (!m[2]) return v; if (m[2] === ':-') return v || m[3]; const re = globRe(m[3]), n = v.length, cuts = [...Array(n + 1).keys()]; if (m[2] === '%' || m[2] === '##') cuts.reverse();
    for (const c of cuts) if (m[2][0] === '%' ? re.test(v.slice(c)) : re.test(v.slice(0, c))) return m[2][0] === '%' ? v.slice(0, c) : v.slice(c); return v;
  }
  async subst(s, ctx) {
    let o = '';
    for (let i = 0; i < s.length;) {
      if (s.startsWith('$(', i) && !s.startsWith('$((', i)) {
        const j = closing(s, i + 1); let b = ''; this.depth++; try { await this.list(s.slice(i + 2, j - 1), { ...ctx, out: x => b += x, tty: false }); } finally { this.depth--; } o += strip(b).replace(/\n+$/, ''); i = j; continue;
      }
      const ar = /^\$\(\(([^()]*(?:\([^()]*\)[^()]*)*)\)\)/.exec(s.slice(i));
      if (ar) { try { o += Math.trunc(calc((await this.subst(ar[1], ctx)).replace(/[A-Za-z_]\w*/g, k => this.vars[k] || 0).replace(/([^/])\/(?!\/)/g, '$1//'))); } catch { throw 'bash: arithmetic error'; } i += ar[0].length; continue; }
      const m = /^\$(?:\{([^}]+)\}|([A-Za-z_]\w*|[?\d$#@*]))/.exec(s.slice(i));
      if (m) { o += this.param(m[1] || m[2]); i += m[0].length; } else o += s[i++];
    }
    return o.replace(/\u0001/g, '$');
  }
  async expand(tok, ctx, single) {
    const w = tok.w; if (!single && w.length === 1 && w[0].q !== 1 && w[0].s === '$@') return this.pos.slice(1);
    let txt = '', pat = '', magic = false;
    for (let i = 0; i < w.length; i++) {
      let { s, q } = w[i];
      if (!q && !i && /^~(\/|$)/.test(s)) s = HOME + s.slice(1);
      if (q !== 1) s = await this.subst(s, ctx);
      txt += s; if (q) pat += s.replace(/[*?[\\]/g, '\\$&'); else { pat += s; if (/[*?[]/.test(s)) magic = true; }
    }
    if (single) return [txt];
    if (magic) { const g = this.glob(pat); if (g.length) return g; }
    if (w.length === 1 && !w[0].q && w[0].s.includes('$')) return txt.split(/\s+/).filter(Boolean);
    return [txt];
  }
  // Run a line typed by the user. Returns what happened, so lessons can check it.
  async run(line) {
    line = line.trim(); const ev = { line, cmds: [], text: '', sh: this, code: 0 };
    if (!line) return ev;
    if (line.includes('!!')) { line = line.replaceAll('!!', this.hist.at(-1) || ''); this.io.write(line + '\n'); }
    const tee = (s) => { ev.text += strip(s); this.io.write(s); };
    try {
      for (;;) { // unfinished, such as a for without its done: ask for the rest
        try { this.tree(line); } catch (e) { if (e === MORE) { const l = await this.io.ask('> '); if (l != null) { line += '\n' + l; continue; } } }
        break;
      }
      this.hist.push(line.replace(/((?:\b(?:do|then|else|in)|[{|;]|&&)[ \t]*)\n\s*/g, '$1 ').replace(/\n\s*/g, '; ')); ev.line = line;
      await this.list(line, { out: tee, err: tee, tty: true, ev, root: false });
    } catch (e) {
      if (typeof e === 'string') { tee(`bash: ${e}\n`); this.code = 1; } else if (e === INT) { this.io.write('^C\n'); this.code = 130; ev.interrupted = true; }
      else if (e === STOP) { const j = this.job(line, true); tee(`^Z\n[${j.id}]+  Stopped                 ${line}\n`); this.code = 148; ev.stopped = true; } else if (!e?.flow) throw e;
    }
    this.depth = 0; this.pos = ['bash']; ev.code = this.code; return ev;
  }
  job(cmd, stopped, secs = 1e6) { const pid = ++this.pid, j = { id: (this.jobs.at(-1)?.id || 0) + 1, pid, cmd: cmd.replace(/\s*&$/, ''), stopped: !!stopped, end: Date.now() + secs * 1000 }; this.jobs.push(j); this.procs.push({ pid, u: 'user', cpu: 0, mem: 0, c: j.cmd }); return j; }
  tidyJobs() { const over = this.jobs.filter(j => !j.stopped && j.end < Date.now()); this.jobs = this.jobs.filter(j => !over.includes(j)); this.procs = this.procs.filter(p => !over.some(j => j.pid === p.pid)); }
  tree(src) { const { toks, open } = tokenize(src); if (open) throw MORE; return parse(toks, Object.fromEntries(Object.entries(this.alias).map(([k, v]) => [k, () => tokenize(v).toks]))); }
  async list(src, ctx) {
    if (this.depth > 40) throw 'too many levels of commands calling themselves';
    let items; try { items = this.tree(src); } catch (e) { if (e !== MORE && typeof e !== 'string') throw e; ctx.err(`bash: ${e === MORE ? 'syntax error: unexpected end of file' : e}\n`); this.code = 2; return; }
    await this.items(items, ctx);
  }
  async items(items, ctx) {
    let skip = false;
    for (const it of items) {
      if (!skip) await this.pipeline(it.pipe, { ...ctx, bg: it.sep === '&' });
      skip = it.sep === '&&' ? this.code !== 0 : it.sep === '||' ? this.code === 0 : false;
    }
  }
  async compound(n, c) {
    c = { ...c, stdin: null, inp: c.stdin != null ? { s: c.stdin } : c.inp };
    if (n.kind === 'group') return this.items(n.body, c); if (n.kind === 'fn') { this.fns[n.name] = n.body; this.code = 0; return; }
    if (n.kind === 'if') { for (const [cond, b] of n.clauses) { await this.items(cond, c); if (this.code === 0) return this.items(b, c); } this.code = 0; if (n.els) await this.items(n.els, c); return; }
    if (n.kind === 'case') { const [v] = await this.expand(n.word, c, true); this.code = 0; for (const [ps, b] of n.arms) for (const p of ps) if (globRe((await this.expand(p, c, true))[0]).test(v)) return this.items(b, c); return; }
    let rounds = 0; const words = []; if (n.kind === 'for') for (const w of n.words || [{ w: [{ s: '$@', q: 0 }] }]) words.push(...await this.expand(w, c));
    for (;;) {
      if (n.kind === 'for') { if (rounds >= words.length) break; this.vars[n.name] = words[rounds]; } else { await this.items(n.cond, c); if ((this.code === 0) === n.until) { this.code = 0; break; } }
      if (++rounds > 5000) { c.err(dim('(Stopped after 5000 rounds.)\n')); throw INT; } if (rounds % 20 === 0) await this.io.sleep(1);
      try { await this.items(n.body, c); } catch (e) { if (e?.flow === 'break') { this.code = 0; break; } if (e?.flow !== 'continue') throw e; }
    }
    if (!rounds) this.code = 0;
  }
  async pipeline(cmds, base) {
    let stdin = base.stdin ?? null;
    for (let i = 0; i < cmds.length; i++) {
      const last = i === cmds.length - 1; let buf = '';
      const ctx = { ...base, stdin, sh: this, io: this.io, out: last ? base.out : s => buf += s, tty: last && base.tty, piped: cmds.length > 1 };
      let app = false;
      try {
        for (const r of cmds[i].r) {
          if (r.op === '2>&1') { ctx.err = ctx.out; continue; }
          const [p] = await this.expand(r.to, base, true);
          if (r.op === '<') { ctx.name = 'bash'; ctx.stdin = this.read(p, ctx); continue; }
          if (p === '/dev/null') { if (r.op !== '2>') ctx.out = () => {}; if (r.op !== '>' && r.op !== '>>') ctx.err = () => {}; ctx.tty = false; continue; }
          if (r.op === '2>') { this.write(p, '', false, base.root); ctx.err = s => this.write(p, strip(s), true, base.root); continue; }
          app = r.op === '>>'; this.write(p, '', app, base.root); ctx.tty = false;
          ctx.out = s => this.write(p, strip(s), true, base.root); if (r.op === '&>') ctx.err = ctx.out;
        }
      } catch (e) { if (typeof e !== 'string') throw e; base.err(`bash: ${e.replace(/^bash: /, '')}\n`); this.code = 1; stdin = ''; continue; }
      if (cmds[i].kind) await this.compound(cmds[i], ctx);
      else {
        const words = [], isSet = t => /^[A-Za-z_]\w*=/.test(t.raw), ws = cmds[i].w, first = ws[0]?.raw;
        try { for (const w of ws) {
          if (isSet(w) && !words.length) { const [v] = await this.expand(w, base, true), k = v.indexOf('='); const subbed = /\$\(/.test(w.raw); if (!subbed) this.code = 0; this.vars[v.slice(0, k)] = v.slice(k + 1); continue; }
          words.push(...await this.expand(w, base, first === '[[' || (isSet(w) && /^(export|local|readonly)$/.test(first))));
        } } catch (e) { if (typeof e !== 'string') throw e; base.err(`bash: ${e}\n`); this.code = 1; stdin = ''; continue; }
        if (words.length) this.code = await this.exec(words, ctx); else if (!ws.length) this.code = 0;
      }
      if (cmds[i].not) this.code = this.code ? 0 : 1;
      stdin = strip(buf);
    }
  }
  async exec([name, ...args], ctx) {
    const rec = { name, args, fl: new Set(args.filter(a => /^-./.test(a)).flatMap(a => [a, ...a.replace(/^-+/, '')])), code: 0, piped: ctx.piped };
    ctx.ev?.cmds.push(rec);
    const c = { ...ctx, name, args }; let code;
    try { code = await this.dispatch(name, args, c); if (typeof code !== 'number') code = 0; }
    catch (e) { if (typeof e !== 'string') throw e; c.err(e + '\n'); code = name === 'ls' || name === 'grep' ? 2 : 1; }
    return rec.code = code;
  }
  async dispatch(name, args, c) {
    if (Object.hasOwn(this.fns, name)) { const old = this.pos; this.pos = [old[0], ...args]; if (++this.depth > 40) throw 'too many levels of commands calling themselves'; try { await this.pipeline([this.fns[name]], c); } catch (e) { if (e?.flow !== 'return') throw e; this.code = e.code; } finally { this.pos = old; this.depth--; } return this.code; }
    if (name.includes('/')) {
      const n = this.get(name); if (!n) { c.err(`bash: ${name}: ${E.no}\n`); return 127; } if (n.t === 'd') { c.err(`bash: ${name}: ${E.isd}\n`); return 126; }
      if (!(n.m & 0o111)) { c.err(`bash: ${name}: ${E.perm}\n`); return 126; }
      const base = name.split('/').pop(); if (n.d === '(program)') return this.dispatch(base, args, { ...c, name: base });
      return this.script(this.read(name, { ...c, name: 'bash' }), args, c, name);
    }
    if (Object.hasOwn(PKG, name) && !this.pkgs.has(PKG[name])) { c.err(`Command '${name}' not found, but can be installed with:\nsudo apt install ${PKG[name]}\n`); return 127; }
    const fn = Object.hasOwn(CMDS, name) && CMDS[name];
    if (fn && !BUILTIN.has(name) && !PKG[name] && !this.get('/usr/bin/' + name)) { c.err(`bash: /usr/bin/${name}: ${E.no}\n`); return 127; }
    if (!fn) {
      c.err(`${name}: command not found\n`);
      if (REAL.has(name)) c.err(dim(`(${name} is a real command, but this practice terminal does not include it.)\n`));
      else { const g = near(name); if (g) c.err(dim(`(Did you mean ${g}?)\n`)); }
      return 127;
    }
    if (args.includes('--help') && DOCS[name]) { c.out(manual(name)); return 0; }
    return fn(c, this);
  }
  // A script gets its own variables and folder, like a separate shell. source shares ours.
  async script(text, args, c, name = 'bash', shared) {
    const old = this.pos, vars = this.vars, cwd = this.cwd, fns = this.fns, host = this.host; this.pos = [name, ...args]; if (!shared) { this.vars = { ...vars }; this.fns = { ...fns }; } this.depth++;
    try { await this.list(text, { ...c, bg: false }); } catch (e) { if (e?.flow !== 'exit' && e?.flow !== 'return') throw e; this.code = e.code; }
    finally { this.depth--; this.pos = old; if (!shared) { this.vars = vars; this.fns = fns; if (host === this.host) this.cwd = cwd; } }
    return this.code;
  }
  names() { return Object.keys(CMDS).filter(n => !PKG[n] || this.pkgs.has(PKG[n])).concat(Object.keys(this.alias), Object.keys(this.fns)); }
  // Tab completion for the text before the cursor.
  complete(text) {
    const m = /(?:\\.|[^\s|;&<>])*$/.exec(text)[0], before = text.slice(0, text.length - m.length), word = m.replace(/\\(.)/g, '$1').replace(/^["']/, '');
    const first = /(^|[|;&]|\bsudo)\s*$/.test(before) && !word.includes('/'); let c, stem = '';
    if (first) c = [...new Set(this.names())].filter(n => n.startsWith(word)).map(n => ({ n, e: ' ' }));
    else {
      const i = word.lastIndexOf('/') + 1; stem = word.slice(0, i); const part = word.slice(i), d = this.get(stem.replace(/^~(?=\/)/, HOME) || '.');
      c = d?.t === 'd' ? Object.keys(d.c).filter(k => k.startsWith(part) && (k[0] !== '.' || part[0] === '.')).map(n => ({ n, e: d.c[n].t === 'd' ? '/' : ' ' })) : [];
    }
    if (!c.length) return { text, options: [] }; c.sort((a, b) => cmp(a.n, b.n));
    let pre = c[0].n; for (const x of c) while (!x.n.startsWith(pre)) pre = pre.slice(0, -1);
    const esc = (stem + pre).replace(/[ '"&;()|<>]/g, '\\$&') + (c.length === 1 ? c[0].e : '');
    return { text: before + (esc.length >= m.length ? esc : m), options: c.length > 1 ? c.map(x => x.n + x.e.trim()) : [] };
  }
}
const cmp = (a, b) => { const k = s => s.replace(/^\.+/, '').toLowerCase(); return k(a) < k(b) ? -1 : k(a) > k(b) ? 1 : a < b ? -1 : a > b ? 1 : 0; };
function near(n) {
  const dist = (a, b) => { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; } return p[b.length]; };
  const sorted = s => [...s].sort().join(''); let best = null, bd = 2;
  for (const c of Object.keys(CMDS)) { const d = sorted(c) === sorted(n) ? 0.5 : dist(n.toLowerCase(), c); if (d < bd && c.length > 1) { bd = d; best = c; } } return best;
}
const human = n => { if (n < 1024) return String(n); let u = -1; do { n /= 1024; u++; } while (n >= 1024 && u < 3); return (n < 10 ? (Math.ceil(n * 10) / 10).toFixed(1) : Math.ceil(n)) + 'KMGT'[u]; };
const mode = n => (n.t === 'f' ? '-' : n.t) + [6, 3, 0].map(s => ['r', 'w', 'x'].map((c, i) => (n.m >> s) & (4 >> i) ? c : '-').join('')).join('');
const MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '), DAY = 'Sun Mon Tue Wed Thu Fri Sat'.split(' '), p2 = n => String(n).padStart(2, '0');
const stamp = t => { const d = new Date(t); return `${MON[d.getMonth()]} ${String(d.getDate()).padStart(2)} ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const clone = (n, o) => n.t === 'd' ? { ...n, o, mt: Date.now(), c: Object.fromEntries(Object.entries(n.c).map(([k, v]) => [k, clone(v, o)])) } : { ...n, o, mt: Date.now() };
const walk = (n, p, f, d = 0) => { f(n, p, d); if (n.t === 'd') for (const k of Object.keys(n.c)) walk(n.c[k], (p === '/' ? '' : p) + '/' + k, f, d + 1); };
const manual = n => { const d = DOCS[n]; return `NAME\n    ${n}\n\nWHAT IT DOES\n    ${d.d}\n\nBEST USED FOR\n    ${d.use}\n\nUSAGE\n    ${d.s}\n` + (d.f ? '\nOPTIONS\n' + Object.entries(d.f).map(([k, v]) => `    ${(k.length > 1 ? k : '-' + k).padEnd(10)} ${v}`).join('\n') + '\n' : '') + `\nEXAMPLE\n    ${d.ex}\n`; };
// Read from files, or from the pipe, or from the keyboard until Ctrl+D.
async function input(c, sh, files) {
  if (files.length) { const r = []; for (const f of files) { if (f === '-') { r.push([f, c.stdin || '']); continue; } try { r.push([f, sh.read(f, c)]); } catch (e) { if (typeof e !== 'string') throw e; c.err(e + '\n'); r.bad = 1; } } return r; }
  if (c.stdin != null) return [['', c.stdin]];
  let s = '', l; while ((l = await c.io.ask('')) != null) s += l + '\n'; return [['', s]];
}
const outl = (c, a) => { if (a.length) c.out(a.join('\n') + '\n'); };
const need = (c, a, n = 1) => { if (a.length < n) throw a.length ? `${c.name}: missing destination file operand after '${a[0]}'` : `${c.name}: missing operand`; };
const PKG = { htop: 'htop', btop: 'btop', trash: 'trash-cli', tree: 'tree' };
const BUILTIN = new Set('cd pwd echo exit history alias unalias export type help true false clear source read test [ [[ return break continue local set shift jobs fg bg unset kill'.split(' '));
const REAL = new Set('vi emacs wget docker npm node gcc make locate ifconfig netstat tmux screen htop watch cal bc dmesg telnet ftp nc traceroute iptables ufw'.split(' '));
const topText = sh => `top - ${new Date().toTimeString().slice(0, 8)} up 2:24, 1 user, load average: 1.02, 0.84, 0.61\nTasks: ${sh.procs.length} total\nMem:  15.5G total, 4.1G used\n\n    PID USER      %CPU  %MEM  COMMAND\n` + sh.procs.slice().sort((a, b) => b.cpu - a.cpu).map(p => `${String(p.pid).padStart(7)} ${p.u.padEnd(8)} ${p.cpu.toFixed(1).padStart(5)} ${p.mem.toFixed(1).padStart(5)}  ${p.c}`).join('\n') + '\n';
const top = (c, sh) => c.tty ? c.io.page(topText(sh), c.name) : c.out(topText(sh));

function lsList(c, sh, f, ents) {
  ents.sort((a, b) => f.t ? b[1].mt - a[1].mt || cmp(a[0], b[0]) : f.S ? nsize(b[1]) - nsize(a[1]) : cmp(a[0], b[0])); if (f.r) ents.reverse();
  const nm = ([k, n]) => c.tty && n.t === 'd' ? blue(k) : n.t === 'l' ? (c.tty ? `\x1b[36m${k}\x1b[0m` : k) + (f.l ? ` -> ${n.d}` : '') : c.tty && n.m & 0o111 ? `\x1b[32m${k}\x1b[0m` : k;
  if (!f.l) { if (ents.length) c.out(ents.map(nm).join(c.tty && !f['1'] ? '  ' : '\n') + '\n'); return; }
  const sz = ents.map(([, n]) => { const s = n.t === 'd' ? 4096 : nsize(n); return f.h ? human(s) : String(s); }), w = Math.max(...sz.map(s => s.length), 1);
  ents.forEach((e, i) => { const n = e[1], l = n.t === 'd' ? 2 + Object.values(n.c).filter(x => x.t === 'd').length : 1; c.out(`${mode(n)} ${l} ${n.o} ${n.g || n.o} ${sz[i].padStart(w)} ${stamp(n.mt)} ${nm(e)}\n`); });
}
function target(sh, c, src, dst) { const d = sh.get(dst); return d?.t === 'd' ? dst.replace(/\/*$/, '/') + sh.up(src).n : dst; }
function calc(s) { // tiny calculator for the python3 prompt
  const t = s.match(/\d+\.?\d*|\*\*|\/\/|[-+*/%()]/g) || []; let i = 0;
  if (t.join('') !== s.replace(/\s/g, '')) throw 0;
  const atom = () => { const x = t[i++]; if (x === '(') { const v = add(); if (t[i++] !== ')') throw 0; return v; } if (x === '-') return -pow(); if (!/^\d/.test(x || '')) throw 0; return +x; };
  const pow = () => { const a = atom(); return t[i] === '**' ? (i++, a ** pow()) : a; };
  const mul = () => { let a = pow(); while (/^(\*|\/|\/\/|%)$/.test(t[i] || '')) { const o = t[i++], b = pow(); if (o !== '*' && !b) throw 'ZeroDivisionError: division by zero'; a = o === '*' ? a * b : o === '/' ? a / b : o === '%' ? ((a % b) + b) % b : Math.floor(a / b); } return a; };
  const add = () => { let a = mul(); while (/^[-+]$/.test(t[i] || '')) a = t[i++] === '+' ? a + mul() : a - mul(); return a; };
  const v = add(); if (i < t.length) throw 0; return v;
}

const CMDS = {
  pwd: (c, sh) => c.out(sh.cwd + '\n'),
  cd(c, sh) {
    if (c.args.length > 1) throw 'bash: cd: too many arguments'; let p = c.args[0] ?? HOME; if (p === '-') { p = sh.prev; c.out(p + '\n'); }
    const n = sh.get(p); if (!n) throw `bash: cd: ${p}: ${E.no}`; if (n.t !== 'd') throw `bash: cd: ${p}: ${E.notd}`; if (!sh.can(n, 1)) throw `bash: cd: ${p}: ${E.perm}`; sh.prev = sh.cwd; sh.cwd = sh.abs(p);
  },
  ls(c, sh) {
    const { f, a } = opts(c, 'lahrtSRd1FA'); const ps = a.length ? a : ['.'], fl = [], ds = []; let code = 0;
    for (const p of ps) { const n = sh.get(p, f.l && !p.endsWith('/')); if (!n) { c.err(`ls: cannot access '${p}': ${E.no}\n`); code = 2; } else (n.t === 'd' && !f.d ? ds : fl).push([p, n]); }
    if (fl.length) lsList(c, sh, f, fl);
    const show = (p, n, head) => {
      if (!sh.can(n, 4, c.root)) { c.err(`ls: cannot open directory '${p}': ${E.perm}\n`); code = 2; return; }
      if (head) c.out(`${p}:\n`); let e = Object.entries(n.c).filter(([k]) => f.a || f.A || k[0] !== '.');
      if (f.l) c.out(`total ${f.h ? human((e.length + (f.a ? 2 : 0)) * 4096) : (e.length + (f.a ? 2 : 0)) * 4}\n`);
      if (f.a) e.push(['.', n], ['..', sh.get(p + '/..')]); lsList(c, sh, f, e);
      if (f.R) for (const [k, v] of e) if (v.t === 'd' && !/^\.\.?$/.test(k)) { c.out('\n'); show(`${p}/${k}`, v, true); }
    };
    ds.forEach(([p, n], i) => { if (i || fl.length) c.out('\n'); show(p, n, ds.length > 1 || fl.length || f.R); }); return code;
  },
  clear: c => c.io.clear(),
  exit(c, sh) { if (sh.depth) throw { flow: 'exit', code: +(c.args[0] ?? sh.code) || 0 }; if (sh.back.length) { const h = sh.host; sh.leave(); c.out(`logout\nConnection to ${h} closed.\n`); return 0; } c.io.exit(); },
  mkdir(c, sh) {
    const { f, a } = opts(c, 'pv'); need(c, a); let code = 0;
    for (const p of a) {
      const mk = q => { const { d, n } = sh.up(q); if (!d) throw `mkdir: cannot create directory '${p}': ${E.no}`; if (d.t !== 'd') throw `mkdir: cannot create directory '${p}': ${E.notd}`; if (!sh.can(d, 2, c.root)) throw `mkdir: cannot create directory '${p}': ${E.perm}`; d.c[n] = dir({}, 0o755, c.root ? 'root' : 'user'); d.mt = Date.now(); if (f.v) c.out(`mkdir: created directory '${q}'\n`); };
      try { if (f.p) { let q = p[0] === '/' ? '/' : ''; for (const s of p.split('/')) if (s) { q += s; if (!sh.get(q)) mk(q); q += '/'; } } else { if (sh.get(p)) throw `mkdir: cannot create directory '${p}': File exists`; mk(p); } }
      catch (e) { if (typeof e !== 'string') throw e; c.err(e + '\n'); code = 1; }
    } return code;
  },
  touch(c, sh) { const { a } = opts(c, 'c'); if (!a.length) throw 'touch: missing file operand'; for (const p of a) { const n = sh.get(p); if (n) n.mt = Date.now(); else try { sh.write(p, '', false, c.root); } catch (e) { throw typeof e === 'string' ? `touch: cannot touch '${e.replace(/: ([^:]*)$/, "': $1")}` : e; } } },
  async rm(c, sh) {
    const { f, a } = opts(c, 'rRfiv'); const R = f.r || f.R; if (!a.length) { if (f.f) return 0; throw 'rm: missing operand'; } let code = 0;
    const fail = s => { c.err(s + '\n'); code = 1; };
    for (const p of a) {
      const { d, n, a: ab } = sh.up(p), x = sh.get(p, true);
      if (/(^|\/)\.\.?\/?$/.test(p)) { fail(`rm: refusing to remove '.' or '..' directory: skipping '${p}'`); continue; }
      if (ab === '/') {
        if (!R) { fail(`rm: cannot remove '/': ${E.isd}`); continue; }
        if (!f.npr) { fail("rm: it is dangerous to operate recursively on '/'\nrm: use --no-preserve-root to override this failsafe"); c.err(dim('(On older systems nothing would have stopped you. Never run this on a real computer.)\n')); continue; }
        if (!c.root) { fail(`rm: cannot remove '/': ${E.perm}`); continue; }
        sh.fs = dir({}, 0o755, 'root'); sh.cwd = '/'; c.io.panic?.(); continue;
      }
      if (!x) { if (!f.f) fail(`rm: cannot remove '${p}': ${E.no}`); continue; }
      if (x.t === 'd' && !R) { fail(`rm: cannot remove '${p}': ${E.isd}`); continue; }
      if (!sh.can(d, 2, c.root)) { fail(`rm: cannot remove '${p}': ${E.perm}`); continue; }
      if (f.i && !/^y/i.test(await c.io.ask(`rm: remove ${x.t === 'd' ? 'directory' : x.d ? 'regular file' : 'regular empty file'} '${p}'? `) || '')) continue;
      delete d.c[n]; d.mt = Date.now(); if ((sh.cwd + '/').startsWith(ab + '/')) sh.cwd = HOME; if (f.v) c.out(`removed ${x.t === 'd' ? 'directory ' : ''}'${p}'\n`);
    } return code;
  },
  rmdir(c, sh) { const { a } = opts(c, 'pv'); need(c, a); for (const p of a) { const n = sh.get(p), { d, n: k } = sh.up(p), e = s => `rmdir: failed to remove '${p}': ${s}`; if (!n) throw e(E.no); if (n.t !== 'd') throw e(E.notd); if (Object.keys(n.c).length) throw e('Directory not empty'); if (!sh.can(d, 2, c.root)) throw e(E.perm); delete d.c[k]; } },
  trash(c, sh) { const { a } = opts(c, 'v'); need(c, a); let t = sh.get(HOME + '/.trash'); if (!t) t = sh.get(HOME).c['.trash'] = dir(); for (const p of a) { const n = sh.get(p), u = sh.up(p); if (!n) throw `trash: cannot trash '${p}': ${E.no}`; if (!sh.can(u.d, 2, c.root)) throw `trash: cannot trash '${p}': ${E.perm}`; t.c[u.n] = n; delete u.d.c[u.n]; } },
  mv(c, sh) {
    const { f, a } = opts(c, 'ivnf'); need(c, a, 2); const dst = a.pop(); if (a.length > 1 && sh.get(dst)?.t !== 'd') throw `mv: target '${dst}': ${E.notd}`;
    for (const p of a) {
      const n = sh.get(p, true), u = sh.up(p); if (!n) throw `mv: cannot stat '${p}': ${E.no}`; const to = target(sh, c, p, dst), v = sh.up(to);
      if (!v.d || v.d.t !== 'd') throw `mv: cannot move '${p}' to '${to}': ${E.no}`; if (u.a === v.a) throw `mv: '${p}' and '${to}' are the same file`;
      if ((v.a + '/').startsWith(u.a + '/')) throw `mv: cannot move '${p}' to a subdirectory of itself, '${to}'`; if (!sh.can(u.d, 2, c.root) || !sh.can(v.d, 2, c.root)) throw `mv: cannot move '${p}' to '${to}': ${E.perm}`;
      if (sh.get(to)?.t === 'd' && n.t === 'f') throw `mv: cannot overwrite directory '${to}'`; delete u.d.c[u.n]; v.d.c[v.n] = n; if ((sh.cwd + '/').startsWith(u.a + '/')) sh.cwd = v.a + sh.cwd.slice(u.a.length); if (f.v) c.out(`renamed '${p}' -> '${to}'\n`);
    }
  },
  cp(c, sh) {
    const { f, a } = opts(c, 'rRvipa'); need(c, a, 2); const dst = a.pop(); if (a.length > 1 && sh.get(dst)?.t !== 'd') throw `cp: target '${dst}': ${E.notd}`; let code = 0;
    for (const p of a) {
      const n = sh.get(p); if (!n) throw `cp: cannot stat '${p}': ${E.no}`; if (n.t === 'd' && !(f.r || f.R || f.a)) { c.err(`cp: -r not specified; omitting directory '${p}'\n`); code = 1; continue; }
      if (!sh.can(n, 4, c.root)) throw `cp: cannot open '${p}' for reading: ${E.perm}`; const to = target(sh, c, p, dst), v = sh.up(to);
      if (!v.d || v.d.t !== 'd') throw `cp: cannot create '${to}': ${E.no}`; if (sh.abs(p) === v.a) throw `cp: '${p}' and '${to}' are the same file`; if ((v.a + '/').startsWith(sh.abs(p) + '/')) throw `cp: cannot copy a directory, '${p}', into itself, '${to}'`; if (!sh.can(v.d, 2, c.root)) throw `cp: cannot create '${to}': ${E.perm}`; if (sh.used() + (n.big || 0) / 1e9 >= sh.disk.size) throw `cp: error writing '${to}': ${E.full}`;
      v.d.c[v.n] = clone(n, c.root ? 'root' : 'user'); if (f.v) c.out(`'${p}' -> '${to}'\n`);
    } return code;
  },
  async cat(c, sh) { const { f, a } = opts(c, 'nA'); const r = await input(c, sh, a); let s = r.map(x => x[1]).join(''); if (f.n) s = lines(s).map((l, i) => `${String(i + 1).padStart(6)}  ${l}\n`).join(''); c.out(s); return r.bad; },
  async head(c, sh) { return ends(c, sh, (l, n) => l.slice(0, n)); },
  async tail(c, sh) {
    if (c.args.some(x => /^-\w*f$/i.test(x))) { const p = c.args.filter(x => /^[^-\d]/.test(x)).at(-1); let seen = sh.read(p, c); outl(c, lines(seen).slice(-10)); const box = sh.get(p); for (;;) { await c.io.sleep(1200); sh.traffic?.(p); if (box.d !== seen) { c.out(box.d.slice(seen.length)); seen = box.d; } } }
    return ends(c, sh, (l, n) => n ? l.slice(-n) : []); },
  async less(c, sh) { const { a } = opts(c, 'NSR'); if (!a.length && c.stdin == null) throw 'Missing filename ("less --help" for help)'; const r = await input(c, sh, a); if (!r.length) return 1; const s = r.map(x => x[1]).join(''); return c.tty ? c.io.page(s, a[0] || 'output') : c.out(s); },
  async diff(c, sh) {
    const { a } = opts(c, ''); if (a.length < 2) throw `diff: missing operand after '${a[0] || 'diff'}'`; const [x, y] = a.map(p => lines(sh.read(p, c)));
    if (x.length * y.length > 4e6) throw 'diff: files too large for this practice terminal';
    const L = Array.from({ length: x.length + 1 }, () => new Uint32Array(y.length + 1)); for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    let i = 0, j = 0, code = 0; const rg = (s, e) => e - s > 1 ? `${s + 1},${e}` : `${e}`;
    while (i < x.length || j < y.length) {
      if (i < x.length && j < y.length && x[i] === y[j]) { i++; j++; continue; } const i0 = i, j0 = j;
      while ((i < x.length || j < y.length) && !(i < x.length && j < y.length && x[i] === y[j])) if (j >= y.length || (i < x.length && L[i + 1][j] >= L[i][j + 1])) i++; else j++;
      c.out(`${i > i0 ? rg(i0, i) : i0}${i > i0 ? j > j0 ? 'c' : 'd' : 'a'}${j > j0 ? rg(j0, j) : j0}\n` + x.slice(i0, i).map(l => `< ${l}\n`).join('') + (i > i0 && j > j0 ? '---\n' : '') + y.slice(j0, j).map(l => `> ${l}\n`).join('')); code = 1;
    } return code;
  },
  echo(c) { const a = c.args.slice(); let nl = '\n', e = false; while (/^-[ne]+$/.test(a[0] || '')) { const x = a.shift(); if (x.includes('n')) nl = ''; if (x.includes('e')) e = true; } let s = a.join(' '); if (e) s = s.replace(/\\n/g, '\n').replace(/\\t/g, '\t'); c.out(s + nl); },
  printf(c) { const [fmt = '', ...a] = c.args; const once = () => fmt.replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/%[sd]/g, () => a.shift() ?? ''); do c.out(once()); while (a.length && /%[sd]/.test(fmt)); },
  async wc(c, sh) {
    const { f, a } = opts(c, 'lwcm'); const all = !(f.l || f.w || f.c || f.m), r = await input(c, sh, a), row = s => [(s.match(/\n/g) || []).length, (s.match(/\S+/g) || []).length, size(s)], rows = r.map(([n, s]) => [row(s), n]);
    if (rows.length > 1) rows.push([rows.reduce((t, [v]) => t.map((q, i) => q + v[i]), [0, 0, 0]), 'total']);
    for (const [v, n] of rows) { const p = v.filter((_, i) => all || [f.l, f.w, f.c || f.m][i]); c.out((p.length > 1 ? p.map(q => String(q).padStart(a.length ? 4 : 7)).join(' ') : p[0]) + (n ? ' ' + n : '') + '\n'); } return r.bad;
  },
  async sort(c, sh) { const { f, a } = opts(c, 'runfhk:t:'), num = s => { const m = /^\s*(-?[\d.]+)\s*([KMGT]?)/.exec(s); return m ? parseFloat(m[1]) * 1024 ** (f.h ? ' KMGT'.indexOf(m[2] || ' ') : 0) : 0; }; let l = (await input(c, sh, a)).flatMap(x => lines(x[1])); const k = s => f.k ? s.trim().split(f.t || /\s+/)[parseInt(f.k) - 1] || '' : s; l.sort((x, y) => f.n || f.h ? num(k(x)) - num(k(y)) || cmp(x, y) : cmp(k(x), k(y))); if (f.u) l = l.filter((x, i) => !i || x !== l[i - 1]); if (f.r) l.reverse(); outl(c, l); },
  async uniq(c, sh) { const { f, a } = opts(c, 'cdui'); const g = []; for (const l of (await input(c, sh, a)).flatMap(x => lines(x[1]))) { const p = g.at(-1); if (p && (f.i ? p[0].toLowerCase() === l.toLowerCase() : p[0] === l)) p[1]++; else g.push([l, 1]); } outl(c, g.filter(x => f.d ? x[1] > 1 : f.u ? x[1] === 1 : true).map(x => f.c ? `${String(x[1]).padStart(7)} ${x[0]}` : x[0])); },
  async grep(c, sh) {
    const { f, a } = opts(c, 'invclrRowEqC:A:B:'); if (!a.length) throw 'Usage: grep [OPTION]... PATTERNS [FILE]...'; let p = a.shift(), re; if (!f.E) p = p.replace(/\\?[+?|(){}]/g, m => m.length > 1 ? m[1] : '\\' + m);
    try { re = new RegExp(f.w ? `\\b(?:${p})\\b` : p, f.i ? 'gi' : 'g'); } catch { throw 'grep: Invalid regular expression'; }
    let files = a, code = 1; const rec = f.r || f.R; if (rec) { files = []; for (const q of a.length ? a : ['.']) { const n = sh.get(q); if (!n) throw `grep: ${q}: ${E.no}`; walk(n, q, (x, path) => x.t === 'f' && files.push(path)); } }
    const r = rec && !files.length ? [] : await input(c, sh, files), many = r.length > 1 || rec, B = +(f.B || f.C || 0), A = +(f.A || f.C || 0);
    for (const [name, s] of r) {
      const l = lines(s), hit = l.map(x => { re.lastIndex = 0; return re.test(x) !== !!f.v; }), n = hit.filter(Boolean).length; if (n) code = 0; if (f.q) continue;
      if (f.l) { if (n) c.out(name + '\n'); continue; } if (f.c) { c.out((many ? name + ':' : '') + n + '\n'); continue; }
      let last = -1; l.forEach((x, i) => {
        let near = false; for (let k = Math.max(0, i - A); k <= Math.min(l.length - 1, i + B); k++) if (hit[k]) near = true; if (!near) return;
        if ((A || B) && last >= 0 && i > last + 1) c.out('--\n'); last = i; const sep = hit[i] ? ':' : '-', pre = (many ? name + sep : '') + (f.n ? i + 1 + sep : '');
        if (f.o) { for (const m of x.match(re) || []) if (m) c.out(pre + m + '\n'); return; } c.out(pre + (c.tty && hit[i] && !f.v ? x.replace(re, m => m && red(m)) : x) + '\n');
      });
    } return r.bad ? 2 : code;
  },
  async find(c, sh) {
    const a = c.args.slice(), ps = []; while (a.length && !/^[-!]/.test(a[0])) ps.push(a.shift()); const T = []; let max = 1e9, not = false, del = false, run = null, code = 0;
    while (a.length) {
      const o = a.shift(), val = () => { if (!a.length) throw `find: missing argument to '${o}'`; return a.shift(); }; let t;
      if (o === '-not' || o === '!') { not = !not; continue; } if (o === '-maxdepth') { max = +val(); continue; } if (o === '-print') continue; if (o === '-delete') { del = true; continue; } if (o === '-exec') { const i = a.findIndex(x => x === ';' || x === '+'); if (i < 1) throw "find: missing argument to '-exec'"; run = a.splice(0, i + 1); continue; }
      if (o === '-mtime') { val(); continue; }
      if (o === '-name' || o === '-iname') { const r = globRe(val(), o === '-iname'); t = (n, p) => r.test(p.split('/').pop()); }
      else if (o === '-type') { const v = val(); if (!/^[fd]$/.test(v)) throw `find: Unknown argument to -type: ${v}`; t = n => n.t === v; }
      else if (o === '-empty') t = n => n.t === 'd' ? !Object.keys(n.c).length : !n.d;
      else if (o === '-size') { const v = val(), m = /^([+-]?)(\d+)([ckMG]?)$/.exec(v); if (!m) throw `find: Invalid argument '${v}' to -size`; const u = { c: 1, k: 1024, M: 1048576, G: 1073741824 }[m[3]] || 512; t = n => { const s = Math.ceil(nsize(n) / u); return m[1] === '+' ? s > m[2] : m[1] === '-' ? s < m[2] : s == m[2]; }; }
      else throw o[0] === '-' ? `find: unknown predicate '${o}'` : `find: paths must precede expression: '${o}'\nfind: possible unquoted pattern after predicate '-name'?`;
      const no = not; not = false; T.push(no ? (n, p) => !t(n, p) : t);
    }
    for (const p of ps.length ? ps : ['.']) {
      const root = sh.get(p); if (!root) { c.err(`find: '${p}': ${E.no}\n`); code = 1; continue; } const found = [];
      const go = (n, q, d) => { if (T.every(t => t(n, q))) found.push(q); if (n.t === 'd' && d < max) { if (!sh.can(n, 4, c.root)) { c.err(`find: '${q}': ${E.perm}\n`); code = 1; return; } for (const k of Object.keys(n.c).sort(cmp)) go(n.c[k], q.replace(/\/$/, '') + '/' + k, d + 1); } }; go(root, p, 0);
      if (run) { const cmd = run.slice(0, -1); if (run.at(-1) === '+') await sh.exec(cmd.flatMap(x => x === '{}' ? found : [x]), c); else for (const q of found) await sh.exec(cmd.map(x => x.replaceAll('{}', q)), c); }
      else if (del) for (const q of found.reverse()) { const u = sh.up(q); if (u.n && u.d && sh.can(u.d, 2, c.root)) delete u.d.c[u.n]; else if (u.n) c.err(`find: cannot delete '${q}': ${E.perm}\n`); } else outl(c, found);
    } return code;
  },
  man(c) { const n = c.args.at(-1); if (!n) throw 'What manual page do you want?\nFor example, try \'man ls\'.'; if (!Object.hasOwn(DOCS, n)) { c.err(`No manual entry for ${n}\n`); return 16; } const s = `${n.toUpperCase()}(1)  short practice manual\n\n${manual(n)}`; return c.tty ? c.io.page(s, 'manual: ' + n) : c.out(s); },
  history: (c, sh) => { if (c.args[0] === '-c') { sh.hist = []; return; } outl(c, sh.hist.map((h, i) => `${String(i + 1).padStart(5)}  ${h}`)); },
  alias(c, sh) { if (!c.args.length) return outl(c, Object.entries(sh.alias).map(([k, v]) => `alias ${k}='${v}'`)); for (const x of c.args) { const i = x.indexOf('='); if (i > 0) sh.alias[x.slice(0, i)] = x.slice(i + 1); else if (Object.hasOwn(sh.alias, x)) c.out(`alias ${x}='${sh.alias[x]}'\n`); else throw `bash: alias: ${x}: not found`; } },
  unalias(c, sh) { for (const x of c.args) { if (!Object.hasOwn(sh.alias, x)) throw `bash: unalias: ${x}: not found`; delete sh.alias[x]; } },
  export(c, sh) { if (!c.args.length) return CMDS.env(c, sh); for (const x of c.args) { const i = x.indexOf('='); if (i > 0) sh.vars[x.slice(0, i)] = x.slice(i + 1); } },
  env: (c, sh) => outl(c, Object.entries(sh.vars).map(([k, v]) => `${k}=${v}`)),
  type(c, sh) { let code = 0; for (const n of c.args) if (Object.hasOwn(sh.alias, n)) c.out(`${n} is aliased to '${sh.alias[n]}'\n`); else if (BUILTIN.has(n)) c.out(`${n} is a shell builtin\n`); else if (sh.names().includes(n)) c.out(`${n} is /usr/bin/${n}\n`); else { c.err(`bash: type: ${n}: not found\n`); code = 1; } return code; },
  which(c, sh) { let code = 0; for (const n of c.args) if (!BUILTIN.has(n) && Object.hasOwn(CMDS, n) && sh.names().includes(n)) c.out(`/usr/bin/${n}\n`); else code = 1; return code; },
  whoami: c => c.out((c.root ? 'root' : 'user') + '\n'),
  who: c => { const d = new Date(); c.out(`user     tty2         ${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} 20:15 (tty2)\n`); },
  hostname: (c, sh) => c.out(sh.host + '\n'), uname: c => c.out(c.args.includes('-a') ? 'Linux linux 6.8.0-practice x86_64 GNU/Linux\n' : 'Linux\n'),
  async sudo(c, sh) { const a = c.args; if (!a.length) throw 'usage: sudo command [arguments]'; if (BUILTIN.has(a[0]) && !/^(echo|pwd|true|false|clear|kill|test|\[)$/.test(a[0])) { c.err(`sudo: ${a[0]}: command not found\n`); return 1; } return sh.exec(a, { ...c, root: true }); },
  apt(c, sh) {
    const [s, ...p] = c.args.filter(x => x[0] !== '-'); if (!s) return c.out('Usage: apt update | apt install PACKAGE | apt remove PACKAGE\n');
    if (!/^(update|upgrade|install|remove)$/.test(s)) throw `E: Invalid operation ${s}`; if (!c.root) throw 'E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)\nE: Unable to acquire the dpkg frontend lock, are you root?';
    if (s === 'update') return c.out('Hit:1 http://archive.example.com stable InRelease\nReading package lists... Done\nAll packages are up to date.\n'); if (s === 'upgrade') return c.out('0 upgraded, 0 newly installed, 0 to remove.\n');
    for (const x of p) { if (!Object.values(PKG).includes(x)) { c.err(`E: Unable to locate package ${x}\n` + dim(`(Available here: ${Object.values(PKG).join(', ')})\n`)); return 100; } if (s === 'install') { if (sh.pkgs.has(x)) c.out(`${x} is already the newest version.\n`); else { sh.pkgs.add(x); c.out(`Reading package lists... Done\nUnpacking ${x} ...\nSetting up ${x} ...\n`); } } else { sh.pkgs.delete(x); c.out(`Removing ${x} ...\n`); } }
  },
  chmod(c, sh) {
    let R = false; const a = c.args.filter(x => x === '-R' ? (R = true, false) : true); const [m, ...fs] = a; if (!m) throw 'chmod: missing operand'; if (!fs.length) throw `chmod: missing operand after '${m}'`;
    const ap = n => { if (/^[0-7]{3,4}$/.test(m)) return parseInt(m, 8); let v = n.m; for (const part of m.split(',')) { const q = /^([ugoa]*)([-+=])([rwxX]*)$/.exec(part); if (!q) throw `chmod: invalid mode: '${m}'`; const bits = (q[3].includes('r') ? 4 : 0) | (q[3].includes('w') ? 2 : 0) | (/x/i.test(q[3]) ? 1 : 0), who = q[1] ? q[1].replace(/a/g, 'ugo') : 'ugo'; let k = 0, w = 0; for (const [ch, s] of [['u', 6], ['g', 3], ['o', 0]]) if (who.includes(ch)) { k |= bits << s; w |= 7 << s; } if (!q[1]) k &= ~0o022; v = q[2] === '+' ? v | k : q[2] === '-' ? v & ~k : v & ~w | k; } return v; };
    for (const p of fs) { const n = sh.get(p); if (!n) throw `chmod: cannot access '${p}': ${E.no}`; if (n.o !== 'user' && !c.root) throw `chmod: changing permissions of '${p}': Operation not permitted`; const v = ap(n); if (R) walk(n, p, x => x.m = ap(x)); else n.m = v; }
  },
  du(c, sh) { const { f, a } = opts(c, 'shac'); const sum = n => { let t = 0; walk(n, '', x => t += x.t === 'd' ? 4 : Math.ceil(nsize(x) / 4096) * 4); return t; }, show = k => f.h ? human(k * 1024) : String(k); for (const p of a.length ? a : ['.']) { const n = sh.get(p); if (!n) throw `du: cannot access '${p}': ${E.no}`; if (f.s || n.t === 'f') c.out(`${show(sum(n))}\t${p}\n`); else { const go = (x, q) => { for (const k of Object.keys(x.c)) if (x.c[k].t === 'd') go(x.c[k], q + '/' + k); else if (f.a) c.out(`${show(sum(x.c[k]))}\t${q}/${k}\n`); c.out(`${show(sum(x))}\t${q}\n`); }; go(n, p); } } },
  df(c, sh) { const { f } = opts(c, 'h'), { size: S } = sh.disk, u = sh.used(), dev = sh.host === 'linux' ? '/dev/nvme0n1p2' : '/dev/vda1', pc = Math.ceil(u / S * 100), g = x => f.h ? (x < 10 && x % 1 ? x.toFixed(1) : Math.round(x)) + 'G' : String(Math.round(x * 1048576)), row = (a, b, d, e, p, m) => c.out(`${a.padEnd(15)} ${b.padStart(9)} ${d.padStart(9)} ${e.padStart(9)} ${p.padStart(4)} ${m}\n`); row('Filesystem', f.h ? 'Size' : '1K-blocks', 'Used', 'Avail', 'Use%', 'Mounted on'); row(dev, g(S), g(u), g(S - u), pc + '%', '/'); row('tmpfs', f.h ? '7.8G' : '8178688', f.h ? '2.1M' : '2150', f.h ? '7.8G' : '8176538', '1%', '/tmp'); for (const m of Object.keys(sh.mounts)) row('/dev/sdb1', g(32), g(4), g(28), '13%', m); },
  ps(c, sh) { sh.tidyJobs(); const all = /a|e/.test(c.args.join('')), me = { pid: ++sh.pid, u: 'user', cpu: 0, mem: 0, c: ['ps', ...c.args].join(' ') }; if (!all) return c.out(`    PID TTY          TIME CMD\n   1450 pts/0    00:00:00 bash\n${String(me.pid).padStart(7)} pts/0    00:00:00 ps\n`); c.out('USER       PID %CPU %MEM COMMAND\n' + [...sh.procs, me].map(p => `${p.u.padEnd(8)} ${String(p.pid).padStart(5)} ${p.cpu.toFixed(1).padStart(4)} ${p.mem.toFixed(1).padStart(4)} ${p.c}\n`).join('')); },
  top, htop: top, btop: top,
  kill(c, sh) { const { hard, a } = sig(c); if (!a.length) throw 'kill: usage: kill [-signal] PID'; for (let x of a) { if (x[0] === '%') { const j = sh.jobs.find(q => q.id === +x.slice(1)); if (!j) throw `bash: kill: ${x}: no such job`; x = String(j.pid); } if (!/^\d+$/.test(x)) throw `bash: kill: ${x}: arguments must be process or job IDs`; const p = sh.procs.find(q => q.pid === +x); if (!p) throw `bash: kill: (${x}) - No such process`; if (p.u === 'root' && !c.root) throw `bash: kill: (${x}) - Operation not permitted`; stop(c, sh, p, hard); } },
  killall(c, sh) { const { hard, a } = sig(c); if (!a.length) throw 'Usage: killall [-signal] NAME'; for (const x of a) { const ps = sh.procs.filter(p => p.c.split(' ')[0].split('/').pop() === x); if (!ps.length) throw `${x}: no process found`; for (const p of ps) { if (p.u === 'root' && !c.root) throw `${x}(${p.pid}): Operation not permitted`; stop(c, sh, p, hard); } } },
  date: c => { const d = new Date(), fm = c.args.find(a => a[0] === '+'); if (fm) return c.out(fm.slice(1).replace(/%F/g, '%Y-%m-%d').replace(/%T/g, '%H:%M:%S').replace(/%([YmdHMSyjsaAbB%])/g, (_, k) => ({ Y: d.getFullYear(), y: p2(d.getFullYear() % 100), m: p2(d.getMonth() + 1), d: p2(d.getDate()), H: p2(d.getHours()), M: p2(d.getMinutes()), S: p2(d.getSeconds()), s: Math.floor(d / 1000), a: DAY[d.getDay()], b: MON[d.getMonth()], '%': '%' })[k] ?? '') + '\n'); const z = /\(([^)]+)\)/.exec(d.toString())?.[1] || '', tz = z.includes(' ') ? z.replace(/[^A-Z]/g, '') : z || 'UTC'; c.out(`${DAY[d.getDay()]} ${MON[d.getMonth()]} ${String(d.getDate()).padStart(2)} ${d.toTimeString().slice(0, 8)} ${tz} ${d.getFullYear()}\n`); },
  async sleep(c, sh) { const s = parseFloat(c.args[0]); if (isNaN(s)) throw c.args[0] ? `sleep: invalid time interval '${c.args[0]}'` : 'sleep: missing operand'; if (c.bg) { const j = sh.job('sleep ' + c.args[0], false, s); c.out(`[${j.id}] ${j.pid}\n`); return; } await c.io.sleep(s * 1000); },
  async ping(c) { const h = c.args.at(-1); if (!h) throw 'ping: usage error: Destination address required'; const k = c.args.indexOf('-c'), n = k >= 0 ? +c.args[k + 1] : c.tty ? Infinity : 4; c.out(`PING ${h} (127.0.0.1) 56(84) bytes of data.\n`); for (let i = 1; i <= n; i++) { c.out(`64 bytes from ${h}: icmp_seq=${i} ttl=64 time=0.0${20 + i % 9} ms\n`); if (i < n && c.tty) await c.io.sleep(700); } },
  async yes(c) { const s = c.args.join(' ') || 'y'; if (!c.tty) return c.out((s + '\n').repeat(1000)); for (;;) { c.out(s + '\n'); await c.io.sleep(60); } },
  seq(c) { const a = c.args.map(Number); if (!a.length || a.some(isNaN)) throw 'seq: missing or invalid operand'; const [s, st, e] = a.length === 1 ? [1, 1, a[0]] : a.length === 2 ? [a[0], 1, a[1]] : a, o = []; if (!st) throw 'seq: invalid Zero increment value'; for (let i = s; st > 0 ? i <= e : i >= e; i += st) { o.push(i); if (o.length > 1e5) break; } outl(c, o); },
  async tee(c, sh) { const { f, a } = opts(c, 'a'); const s = (await input(c, sh, []))[0][1]; for (const p of a) try { sh.write(p, s, f.a, c.root); } catch (e) { if (typeof e !== 'string') throw e; c.err(`tee: ${e}\n`); } c.out(s); },
  async cut(c, sh) { const { f, a } = opts(c, 'd:f:c:'), spec = f.f || f.c; if (!spec) throw 'cut: you must specify a list of bytes, characters, or fields'; const rs = spec.split(',').map(x => { const [p, q] = x.split('-'); return x.includes('-') ? [+p || 1, +q || 1e9] : [+p, +p]; }), pick = v => v.filter((_, i) => rs.some(([p, q]) => i + 1 >= p && i + 1 <= q)), d = f.d || '\t'; outl(c, (await input(c, sh, a)).flatMap(x => lines(x[1])).map(l => f.c ? pick([...l]).join('') : l.includes(d) ? pick(l.split(d)).join(d) : l)); },
  async tr(c, sh) { const { f, a } = opts(c, 'ds'); const ex = s => [...s.replace(/\\n/g, '\n').replace(/(.)-(.)/gs, (_, p, q) => { let o = ''; for (let i = p.charCodeAt(0); i <= q.charCodeAt(0); i++) o += String.fromCharCode(i); return o; })]; if (!a.length || (!f.d && !f.s && a.length < 2)) throw 'tr: missing operand'; const s = (await input(c, sh, []))[0][1], p = ex(a[0]), q = ex(a[1] || ''); let o = [...s].map(x => { const i = p.indexOf(x); return i < 0 ? x : f.d ? '' : q.length ? q[Math.min(i, q.length - 1)] : x; }); if (f.s) { const set = q.length ? q : p; o = o.filter((x, i) => x !== o[i - 1] || !set.includes(x)); } c.out(o.join('')); },
  tree(c, sh) { const p = c.args.find(x => x[0] !== '-') || '.', n = sh.get(p); if (!n) throw `${p} [error opening dir]`; c.out(p + '\n'); let d = 0, fl = 0; const go = (x, pre) => { const k = Object.keys(x.c).filter(y => y[0] !== '.').sort(cmp); k.forEach((y, i) => { const z = x.c[y], e = i === k.length - 1; z.t === 'd' ? d++ : fl++; c.out(pre + (e ? '└── ' : '├── ') + (c.tty && z.t === 'd' ? blue(y) : y) + '\n'); if (z.t === 'd') go(z, pre + (e ? '    ' : '│   ')); }); }; if (n.t === 'd') go(n, ''); c.out(`\n${d} directories, ${fl} files\n`); },
  'xdg-open'(c, sh) { const p = c.args[0]; if (!p) throw 'Usage: xdg-open { file | URL }'; const n = sh.get(p); if (!n) throw `xdg-open: file '${p}' does not exist`; if (n.t === 'f') sh.read(p, c); c.io.open?.(n.t === 'd' ? 'files' : /\.html$/.test(p) ? 'browser' : 'editor', sh.abs(p)); if (/\.html$/.test(p)) firefoxProc(sh); },
  firefox(c, sh) { const p = c.args[0]; if (/^https?:|^www\./.test(p || '')) c.out(dim('(There is no internet in here, only the files on this computer.)\n')); else if (p && !sh.get(p)) throw `firefox: ${p}: ${E.no}`; firefoxProc(sh); c.io.open?.('browser', p && sh.get(p) ? sh.abs(p) : ''); },
  nano(c, sh) { const p = c.args[0]; if (!p) throw 'nano: give a file name, such as: nano notes.txt'; const n = sh.get(p); if (n) sh.read(p, c); else if (sh.up(p).d?.t !== 'd') throw `nano: ${p}: ${E.no}`; c.io.open?.(c.name === 'vim' ? 'vim' : 'editor', sh.abs(p), c.root); },
  reboot(c) { if (!c.root) throw 'reboot: Permission denied (try: sudo reboot)'; c.io.reboot?.(); },
  async python3(c) {
    if (c.args.length || c.stdin != null) { c.err(dim('(This practice terminal only has the interactive Python prompt. Type python3 on its own.)\n')); return 1; } c.out('Python 3.12.3 (practice version: sums and print only)\nType exit() or press Ctrl+D to leave.\n'); let l;
    while ((l = await c.io.ask('>>> ')) != null) { l = l.trim(); if (!l) continue; if (/^(exit|quit)(\(\))?$/.test(l)) return; const s = /^print\((.*)\)$/.exec(l), x = s ? s[1].trim() : l, q = /^(["'])((?:(?!\1).)*)\1$/.exec(x); try { c.out((q ? s ? q[2] : `'${q[2]}'` : calc(x)) + '\n'); } catch (e) { c.err(typeof e === 'string' ? e + '\n' : dim('(Only sums like 2 + 3 * 4 and print("text") work here.)\n')); } } c.out('\n');
  },
  async bash(c, sh) { if (!c.args.length) return c.out(dim('(You are already in a shell.)\n')); if (c.args[0] === '-c') return sh.script(c.args[1] || '', c.args.slice(2), c); return sh.script(sh.read(c.args[0], c), c.args.slice(1), c, c.args[0]); },
  source: (c, sh) => sh.script(sh.read(c.args[0] || '', c), c.args.slice(1), c, 'bash', true),
  true: () => 0, false: () => 1,
  help(c, sh) { c.out('Commands you can use here:\n\n' + [...new Set(sh.names())].sort().join('  ') + '\n\nType man followed by a name to learn about one, such as: man ls\n'); }
};
CMDS.sh = CMDS.bash; CMDS.vim = CMDS.nano;
const kit = { E, INT, dir, file, lines, dim, opts, input, outl, walk, clone, nsize, human, stamp, stop, p2, HOME, proNames, tail: () => CMDS.tail };
Object.assign(CMDS, pro(kit));
function firefoxProc(sh) { if (!sh.procs.some(x => x.c.includes('firefox-bin'))) sh.procs.push({ pid: ++sh.pid, u: 'user', cpu: 3.2, mem: 4.5, c: '/usr/lib/firefox/firefox-bin' }); }
async function ends(c, sh, pick) { const { f, a } = opts(c, 'n:qf'), n = Math.abs(parseInt(f.n ?? 10)); if (isNaN(n)) throw `${c.name}: invalid number of lines: '${f.n}'`; const r = await input(c, sh, a); r.forEach(([k, s], i) => { if (r.length > 1) c.out(`${i ? '\n' : ''}==> ${k} <==\n`); outl(c, pick(lines(s), n)); }); return r.bad; }
function sig(c) { let hard = false; const a = c.args.filter(x => { if (x[0] !== '-') return true; const s = x.slice(1).replace(/^SIG/, ''); if (/^(9|KILL)$/.test(s)) hard = true; else if (!/^(15|TERM|2|INT|1|HUP)$/.test(s)) throw `bash: kill: ${s}: invalid signal specification`; return false; }); return { hard, a }; }
function stop(c, sh, p, hard) { if (p.pid === 1) { c.err(dim('(PID 1 runs the whole system. Linux protects it.)\n')); return; } if (p.pid === 1450) { if (hard) c.io.exit(); return; } sh.procs = sh.procs.filter(q => q !== p); sh.jobs = sh.jobs.filter(j => j.pid !== p.pid); }

// ---------- plain-language explanations ----------
const KWX = { if: 'If this command works', then: 'then do this', elif: 'Otherwise, if this works', else: 'Otherwise do this', fi: 'End of the if', for: 'Repeat once for each item in a list', while: 'Repeat as long as this works', until: 'Repeat until this works', do: 'Start of what is repeated', done: 'End of the loop', case: 'Compare a value with several patterns', esac: 'End of the case', '{': 'Start of a group', '}': 'End of a group', '!': 'True if this fails' };
const OPX = { '|': 'Pipe: sends the output on the left into the command on the right', '>': 'Saves the output in a file, replacing what was there', '>>': 'Adds the output to the end of a file', '<': 'Feeds a file into the command', '&&': 'Runs the next command only if this one worked', '||': 'Runs the next command only if this one failed', ';': 'Then runs the next command', '&': 'Runs it in the background', '2>': 'Sends error messages to a file', '&>': 'Sends output and errors to a file', '2>&1': 'Sends errors to the same place as the output', ';;': 'End of this choice' };
function explain(line, alias = {}) {
  const parts = [], { toks } = tokenize(line); let cmd = null, start = true, val = null, redir = false, n = 0;
  for (const t of toks) {
    const raw = t.raw;
    if (t.op === '\n') { start = true; cmd = null; continue; }
    if (t.op) { parts.push({ raw, kind: 'op', text: OPX[raw] }); if (raw === '2>&1') ; else if (/[<>]/.test(raw)) redir = true; else { start = true; cmd = null; } val = null; continue; }
    if (redir) { parts.push({ raw, kind: 'arg', text: raw === '/dev/null' ? 'A black hole: throws the output away' : 'The file to use' }); redir = false; continue; }
    if (cmd && cmd === DOCS.xargs && !val && raw[0] !== '-') start = true; // the command xargs runs
    if (start) {
      const d = Object.hasOwn(DOCS, raw) ? DOCS[raw] : null; n = 0;
      if (Object.hasOwn(KWX, raw)) { parts.push({ raw, kind: 'op', text: KWX[raw] }); if (raw === 'for') { start = false; cmd = { a: ['The variable that holds the current item', 'What to go through', 'What to go through'] }; } else start = !/^(case|fi|done|esac|\})$/.test(raw); continue; }
      if (/^[A-Za-z_]\w*=/.test(raw)) { parts.push({ raw, kind: 'cmd', text: `Saves a value in the variable ${raw.split('=')[0]}` }); continue; }
      if (/^[\w-]+\(\)$/.test(raw)) { parts.push({ raw, kind: 'cmd', text: 'Creates a function: your own command' }); continue; }
      if (Object.hasOwn(alias, raw) && !d) parts.push({ raw, kind: 'cmd', text: `Your shortcut for: ${alias[raw]}` });
      else if (/^\.?\.?\/|^~\//.test(raw)) parts.push({ raw, kind: 'cmd', text: 'Runs this file as a program' });
      else parts.push({ raw, kind: d ? 'cmd' : 'unk', name: d && raw, text: d ? d.d : 'Not a command I know yet. Keep typing, or press Tab.' });
      cmd = d; start = raw === 'sudo' || raw === 'nohup'; val = null; continue;
    }
    if (val) { parts.push({ raw, kind: 'arg', text: val }); val = null; continue; }
    const F = cmd?.f || {};
    if (/^-./.test(raw) || raw === '!') {
      if (Object.hasOwn(F, raw)) { parts.push({ raw, kind: 'flag', text: F[raw] }); if (cmd.v?.[raw]) val = cmd.v[raw]; }
      else if (/^-[A-Za-z0-9]+$/.test(raw) || cmd?.v?.[raw[1]]) { const m = /^-(\d+)$/.exec(raw); if (m && F.n) { parts.push({ raw, kind: 'flag', text: `Show ${m[1]} lines` }); continue; } for (let i = 1; i < raw.length; i++) { const ch = raw[i]; if (cmd?.v?.[ch]) { const rest = raw.slice(i + 1); parts.push({ raw: '-' + ch + rest, kind: 'flag', text: F[ch] }); if (!rest) val = cmd.v[ch]; break; } parts.push({ raw: '-' + ch, kind: Object.hasOwn(F, ch) ? 'flag' : 'unk', text: Object.hasOwn(F, ch) ? F[ch] : 'An option I have no note for' }); } }
      else parts.push({ raw, kind: 'flag', text: 'An option that changes how the command works' }); continue;
    }
    if (raw === 'in' && n) { parts.push({ raw, kind: 'op', text: 'Goes before the list' }); continue; }
    if (/^"?\$[({]?\w/.test(raw) && !/^"?\$\(/.test(raw)) { parts.push({ raw, kind: 'arg', text: /\$\{?\d/.test(raw) ? 'A value given to the script' : 'The value stored in a variable' }); n++; continue; }
    if (/^"?\$\([^(]/.test(raw)) { parts.push({ raw, kind: 'arg', text: 'Runs the command inside and uses what it prints' }); n++; continue; }
    const sp = { '.': 'This folder', '..': 'The folder one level up', '~': 'Your home folder', '/': 'The root: the top of the whole system', '*': 'Everything here (except hidden files)', '-': 'The folder you were in before' };
    const a = cmd?.a, base = Array.isArray(a) ? a[Math.min(n, a.length - 1)] : a; n++;
    const wild = t.w.some(p => !p.q && /[*?]/.test(p.s));
    parts.push({ raw, kind: 'arg', text: sp[raw] || (wild ? 'A pattern: * is any text, ? is any one character' : base || 'What the command works on') });
  }
  return parts;
}
export { STOP, Shell, explain, strip as stripAnsi, INT, CMDS, mode, human, size };
