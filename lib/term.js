// The terminal on screen: typing, history, the pager and drawing output. It owns its own DOM element,
// so the window around it can close and reopen without losing anything.
import { Shell, INT, STOP } from './shell.js';

const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const COL = { 2: 'd', 31: 'r', 32: 'g', 34: 'b' };
export class Term {
  constructor(opt = {}) {
    const root = this.root = el('div', { className: 'term' }), id = 'term-input';
    this.opt = opt; this.log = el('div', { className: 'log' }); this.view = el('div', { className: 'page', hidden: true });
    this.label = el('label', { htmlFor: id }); this.input = el('input', { id, type: 'text', autocomplete: 'off', spellcheck: false, ariaLabel: 'Command' });
    for (const [k, v] of [['autocapitalize', 'none'], ['autocorrect', 'off'], ['enterkeyhint', 'go']]) this.input.setAttribute(k, v);
    this.scroller = el('div', { className: 'scroller' }, this.log, this.view, this.row = el('div', { className: 'row' }, this.label, this.input));
    const key = (t, f) => el('button', { type: 'button', textContent: t, onclick: () => { f(); this.input.focus(); } });
    this.quit = key('q (quit)', () => this.closePage()); this.quit.hidden = true;
    root.append(this.scroller, el('div', { className: 'keys' }, key('Tab', () => this.tab()), key('Up', () => this.recall(-1)), key('Down', () => this.recall(1)), key('Ctrl+C', () => this.interrupt()), key('Ctrl+Z', () => this.pause()), key('Ctrl+D', () => this.eof()), this.quit));
    this.shell = this.make(opt.saved);
    this.pos = 0; this.draft = ''; this.setPrompt();
    this.scroller.addEventListener('click', () => { if (!String(getSelection())) this.input.focus({ preventScroll: true }); });
    this.input.addEventListener('keydown', e => this.key(e));
    this.input.addEventListener('input', () => { if (this.pager) return this.pageKey(); this.recalled = false; if (!this.asking && !this.busy) opt.typing?.(this.input.value); });
  }
  // Each shell gets its own connection to the screen, so one stopped by a reset cannot print any more.
  make(saved) {
    const live = f => (...a) => sh === this.shell ? f(...a) : undefined, io = this.opt.io || {};
    const sh = new Shell({
      write: live(s => this.write(s)), ask: (p, secret) => this.ask(p, secret), sleep: ms => this.sleep(ms), page: (t, n) => this.page(t, n),
      clear: live(() => { this.log.textContent = ''; }), exit: live(() => { this.exited = true; }),
      open: live((...a) => io.open?.(...a)), panic: live(() => io.panic?.()), reboot: live(() => io.reboot?.())
    }, saved);
    return sh;
  }
  write(s) {
    let cls = ''; const f = document.createDocumentFragment();
    for (const p of s.split(/(\x1b\[\d+m)/)) { const m = /^\x1b\[(\d+)m$/.exec(p); if (m) cls = COL[m[1]] || ''; else if (p) f.append(cls ? el('span', { className: cls, textContent: p }) : p); }
    this.log.append(f); while (this.log.childNodes.length > 4000) this.log.firstChild.remove(); this.end();
  }
  end() { this.scroller.scrollTop = this.scroller.scrollHeight; }
  setPrompt() {
    this.input.placeholder = ' '; // :placeholder-shown draws the empty prompt's block cursor
    this.label.replaceChildren(el('span', { className: 'g', textContent: 'user@' + this.shell.host }), ':', el('span', { className: 'ps', textContent: this.shell.prompt }), '$ ');
  }
  key(e) {
    const k = e.key.toLowerCase();
    if (e.isComposing) return;
    if (e.ctrlKey && !e.altKey && !e.metaKey) {
      const i = this.input;
      if (k === 'c') { if (i.selectionStart !== i.selectionEnd || String(getSelection())) return; e.preventDefault(); this.interrupt(); }
      else if (k === 'z' && this.busy) { e.preventDefault(); this.pause(); }
      else if (k === 'l') { e.preventDefault(); if (!this.pager) this.log.textContent = ''; }
      else if (k === 'd') { e.preventDefault(); this.eof(); }
      else if (k === 'u') { e.preventDefault(); i.value = i.value.slice(i.selectionStart); i.setSelectionRange(0, 0); this.opt.typing?.(i.value); }
      return;
    }
    if (this.pager) { const h = this.scroller.clientHeight * .8, d = { arrowdown: 48, arrowup: -48, pagedown: h, pageup: -h }[k]; if (d) { e.preventDefault(); this.scroller.scrollTop += d; } else if (k === 'escape') this.closePage(); else if (k === 'enter') { e.preventDefault(); this.search(this.input.value); } return; }
    if (k === 'enter') { e.preventDefault(); this.enter(); }
    else if (k === 'tab' && !e.shiftKey && this.input.value) { e.preventDefault(); this.tab(); }
    else if (k === 'arrowup' || k === 'arrowdown') { e.preventDefault(); this.recall(k === 'arrowup' ? -1 : 1); }
  }
  tab() {
    if (this.busy || this.pager || this.asking) return; const i = this.input, at = i.selectionStart ?? i.value.length, r = this.shell.complete(i.value.slice(0, at));
    if (r.text === i.value.slice(0, at) && r.options.length) this.write(`${this.label.textContent}${i.value}\n${r.options.join('  ')}\n`);
    i.value = r.text + i.value.slice(at); i.setSelectionRange(r.text.length, r.text.length); this.opt.typing?.(i.value);
  }
  recall(d) {
    if (this.pager) { this.scroller.scrollTop += d * 48; return; } if (this.busy) return;
    const h = this.shell.hist; if (this.pos === 0) this.draft = this.input.value; this.pos = Math.max(-h.length, Math.min(0, this.pos + d));
    const v = this.pos ? h[h.length + this.pos] : this.draft; this.input.value = v; this.recalled = this.pos < 0; this.input.setSelectionRange(v.length, v.length); this.opt.typing?.(v); this.end();
  }
  interrupt() {
    if (this.pager) return this.closePage();
    if (this.pending) { const p = this.pending; this.pending = null; this.asking = false; this.hide(false); this.input.value = ''; p.no(INT); }
    else if (!this.busy) { this.write(this.label.textContent + this.input.value + '^C\n'); this.input.value = ''; this.pos = 0; this.opt.typing?.(''); }
  }
  // Ctrl+Z: put the running program on hold.
  pause() { if (this.pending && !this.asking) { const p = this.pending; this.pending = null; p.no(STOP); } }
  eof() {
    if (this.pager) return this.closePage();
    if (this.asking) this.answer(null); else if (!this.busy && !this.input.value) this.submit('exit');
  }
  wait(f) { return new Promise((yes, no) => { this.pending = { yes, no }; f?.(yes); }); }
  sleep(ms) { let t; return this.wait(yes => t = setTimeout(() => { this.pending = null; yes(); }, ms)).finally(() => clearTimeout(t)); }
  hide(on) { this.input.classList.toggle('secret', !!on); }
  // With secret, nothing shows while typing, as with real passwords.
  ask(p, secret) { this.asking = true; this.hide(secret); this.label.textContent = p; this.input.value = ''; this.row.hidden = false; this.end(); if (this.focused) this.input.focus(); return this.wait(); }
  answer(v) { const p = this.pending; this.pending = null; this.asking = false; this.write(this.label.textContent + (this.input.classList.contains('secret') ? '' : v ?? '') + (v == null ? '' : '\n')); this.input.value = ''; this.label.textContent = ''; this.hide(false); p.yes(v); }
  page(t, name) {
    this.pager = { t, name }; this.log.hidden = true; this.view.hidden = false; this.view.textContent = t; this.quit.hidden = false; this.row.hidden = false; this.input.value = ''; this.input.placeholder = 'q quits, /word searches';
    this.label.textContent = ':'; this.scroller.insertBefore(this.row, this.view); this.row.style.cssText = 'position:sticky;top:0;background:var(--night)'; this.scroller.scrollTop = 0; if (this.focused) this.input.focus({ preventScroll: true });
    return new Promise(yes => this.pager.done = yes);
  }
  pageKey() {
    const v = this.input.value, s = this.scroller, act = { q: () => this.closePage(), j: () => s.scrollTop += 24, k: () => s.scrollTop -= 24, ' ': () => s.scrollTop += s.clientHeight * .8, n: () => this.hop(1), N: () => this.hop(-1), g: () => s.scrollTop = 0, G: () => s.scrollTop = s.scrollHeight }[v];
    if (act) { this.input.value = ''; act(); }
  }
  search(v) {
    const w = v.replace(/^\//, ''); this.input.value = ''; if (!w) return this.scroller.scrollTop += 24;
    const t = this.pager.t, f = document.createDocumentFragment(); let i = 0, j; while ((j = t.indexOf(w, i)) >= 0) { f.append(t.slice(i, j), el('mark', { textContent: w })); i = j + w.length; } f.append(t.slice(i)); this.view.replaceChildren(f);
    this.input.placeholder = i ? 'n next match, q quits' : 'Not found. q quits'; this.at = -1; this.hop(1);
  }
  hop(d) { const m = this.view.querySelectorAll('mark'); if (!m.length) return; this.at = (this.at + d + m.length) % m.length; this.scroller.scrollTop = m[this.at].offsetTop - this.scroller.offsetTop - 72; }
  closePage() { if (!this.pager) return; const d = this.pager.done; this.pager = null; this.view.hidden = true; this.log.hidden = false; this.quit.hidden = true; this.row.style.cssText = ''; this.scroller.append(this.row); this.input.value = ''; this.input.placeholder = ''; this.end(); d(); }
  enter() { if (this.asking) return this.answer(this.input.value); if (!this.busy) this.submit(this.input.value); }
  async submit(line) {
    if (this.busy || this.pager) return; this.busy = true; this.focused = document.activeElement === this.input; const recalled = this.recalled;
    this.log.append(...[...this.label.childNodes].map(n => n.cloneNode(true)), line + '\n'); this.input.value = ''; this.pos = 0; this.recalled = false; this.label.textContent = ''; this.end();
    const sh = this.shell; let ev;
    try { ev = await sh.run(line); } catch (e) { console.error(e); this.write('(Something went wrong in the simulator. Try another command.)\n'); }
    if (sh !== this.shell) return; this.busy = false;
    if (this.exited) { this.exited = false; this.log.textContent = ''; sh.cwd = '/home/user'; this.opt.io?.exit?.(); }
    this.setPrompt(); this.end(); if (ev) { ev.recalled = recalled; if (line.trim()) this.opt.ran?.(ev); }
  }
  // Put a command at the prompt, ready for Enter.
  fill(s) { if (this.pager) this.closePage(); if (this.busy) return; this.input.value = s; this.input.focus(); this.opt.typing?.(s); }
  // Switch to another shell session with a clean screen.
  use(sh, hello) {
    if (this.pager) this.closePage();
    const p = this.pending; this.pending = null; this.shell = sh; this.busy = this.asking = this.exited = this.recalled = false; this.pos = 0;
    if (p) p.no(INT);
    this.hide(false); this.log.textContent = ''; this.input.value = ''; this.setPrompt();
    if (hello) {
      this.log.append(el('div', { className: 'welcome' },
        el('strong', { textContent: 'Welcome to Linux Lab!' }),
        el('span', { textContent: hello })));
      this.end();
    }
  }
}
