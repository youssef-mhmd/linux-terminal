import { useLayoutEffect, useRef, useState } from 'react';
import { useOS } from '@/lib/os';
import { Rich } from './apps';

// A small vim: enough to edit a file the way the lesson teaches it.
type State = { t: string; c: number; m: 'normal' | 'insert' | 'line'; cmd: string };
const TIP = { normal: '`i` type text, `o` new line, `x` delete a character, `dd` delete a line, `u` undo, `:wq` save and quit', insert: 'You are typing text. `Esc` goes back to normal mode.', line: '`Enter` runs it, `Esc` cancels.' };
export default function Vim({ path }: { path: string }) {
  const os = useOS(), disk = os.sh.get(path)?.d ?? '', area = useRef<HTMLTextAreaElement>(null), first = useRef(''), old = useRef<[string, number][]>([]), yank = useRef(''), caret = useRef<number | null>(null);
  const [s, setS] = useState<State>({ t: disk, c: 0, m: 'normal', cmd: '' }), [msg, setMsg] = useState(`"${path.split('/').pop()}" ${disk ? disk.split('\n').length - 1 + ' lines' : '[New]'}`);
  // In normal mode one character is selected, which looks like vim's block cursor.
  useLayoutEffect(() => { const a = area.current!; if (document.activeElement !== a) a.focus({ preventScroll: true }); if (s.m !== 'insert') a.setSelectionRange(s.c, s.c + 1); else if (caret.current !== null) { a.setSelectionRange(caret.current, caret.current); caret.current = null; } }, [s]);
  const insert = (t: string, c: number) => { old.current.push([s.t, s.c]); setMsg(''); caret.current = c; setS({ t, c, m: 'insert', cmd: '' }); };
  const quit = () => { os.close('editor'); os.open('terminal'); os.term.input.focus({ preventScroll: true }); };
  const command = (cmd: string) => {
    const m = /^(\d+|w|q|wq|x)(!?)$/.exec(cmd.trim()), back = { ...s, m: 'normal' as const, cmd: '' }; setMsg('');
    if (!m) { setMsg(cmd.trim() ? `E492: Not an editor command: ${cmd}` : ''); return setS(back); }
    if (/\d/.test(m[1])) { const l = s.t.split('\n'); return setS({ ...back, c: l.slice(0, Math.min(+m[1], l.length) - 1).join('\n').length + (+m[1] > 1 ? 1 : 0) }); }
    if (m[1] !== 'q') { const t = s.t && !s.t.endsWith('\n') ? s.t + '\n' : s.t, bad = os.save(path, t); if (bad) { setMsg(`E212: ${bad}`); return setS(back); } setMsg(`"${path.split('/').pop()}" written`); setS({ ...back, t }); }
    else if (s.t !== disk && !m[2]) { setMsg('E37: No write since last change (add ! to override)'); return setS(back); }
    if (m[1] !== 'w') quit();
  };
  const press = (k: string) => {
    const { t, c } = s, a = t.lastIndexOf('\n', c - 1) + 1, e = t.indexOf('\n', c) < 0 ? t.length : t.indexOf('\n', c), col = c - a, was = first.current; first.current = '';
    const to = (n: number) => setS({ ...s, c: Math.max(0, Math.min(t.length, n)) }), edit = (nt: string, n: number) => { old.current.push([t, c]); setMsg(''); setS({ ...s, t: nt, c: Math.max(0, Math.min(nt.length, n)) }); };
    if (was === 'd' && k === 'd') { yank.current = t.slice(a, e) + '\n'; const nt = t.slice(0, a) + t.slice(e + 1); return edit(nt, a < nt.length ? a : nt.lastIndexOf('\n', nt.length - 2) + 1); }
    if (was === 'y' && k === 'y') { yank.current = t.slice(a, e) + '\n'; return setMsg('1 line copied'); }
    if (was === 'g' && k === 'g') return to(0);
    switch (k) {
      case 'd': case 'y': case 'g': first.current = k; return;
      case ':': setMsg(''); return setS({ ...s, m: 'line' });
      case 'i': return insert(t, c); case 'a': return insert(t, Math.min(e, c + 1)); case 'I': return insert(t, a); case 'A': return insert(t, e);
      case 'o': return insert(t.slice(0, e) + '\n' + t.slice(e), e + 1); case 'O': return insert(t.slice(0, a) + '\n' + t.slice(a), a);
      case 'x': if (c < e) edit(t.slice(0, c) + t.slice(c + 1), c); return;
      case 'p': if (yank.current) { const at = e < t.length ? e + 1 : e; edit(t.slice(0, at) + (at === e && t ? '\n' : '') + yank.current + t.slice(at), at); } return;
      case 'u': { const o = old.current.pop(); if (o) setS({ ...s, t: o[0], c: o[1] }); else setMsg('Already at oldest change'); return; }
      case 'h': case 'ArrowLeft': case 'Backspace': return to(Math.max(a, c - 1)); case 'l': case 'ArrowRight': case ' ': return to(Math.min(Math.max(a, e - 1), c + 1));
      case 'j': case 'ArrowDown': case 'Enter': { if (e + 1 >= t.length) return; const n = t.indexOf('\n', e + 1); return to(Math.min(e + 1 + col, Math.max(e + 1, (n < 0 ? t.length : n) - 1))); }
      case 'k': case 'ArrowUp': { if (!a) return; const p = t.lastIndexOf('\n', a - 2) + 1; return to(Math.min(p + col, Math.max(p, a - 2))); }
      case '0': case 'Home': return to(a); case '$': case 'End': return to(Math.max(a, e - 1)); case 'G': return to(t.replace(/\n$/, '').lastIndexOf('\n') + 1);
      case 'w': { const m = /^(\w+|[^\w\s]+)?\s*/.exec(t.slice(c)); return to(c + (m?.[0].length ?? 0)); } case 'b': { const m = /(\w+|[^\w\s]+)\s*$/.exec(t.slice(0, c)); return to(m ? m.index : 0); }
      default: if (k.length === 1) setMsg(`${k} does nothing here. Press i to type text.`);
    }
  };
  const esc = () => { first.current = ''; if (s.m === 'insert') { const c = area.current!.selectionStart, a = s.t.lastIndexOf('\n', c - 1) + 1; setS({ ...s, m: 'normal', c: Math.max(a, c - 1) }); } else setS({ ...s, m: 'normal', cmd: '' }); };
  const line = (k: string) => { if (k === 'Enter') command(s.cmd); else if (k === 'Backspace') setS(s.cmd ? { ...s, cmd: s.cmd.slice(0, -1) } : { ...s, m: 'normal' }); else if (k.length === 1) setS({ ...s, cmd: s.cmd + k }); };
  return (
    <div className={`vim ${s.m === 'insert' ? 'insert' : 'normal'}`}>
      <textarea ref={area} autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-label={`${path} in vim, ${s.m === 'insert' ? 'insert' : 'normal'} mode`} value={s.t}
        onChange={e => { const v = e.target.value; if (s.m === 'insert') return setS({ ...s, t: v }); const k = v.length > s.t.length - 1 ? v[e.target.selectionStart - 1] : ''; if (k) (s.m === 'line' ? line : press)(k === '\n' ? 'Enter' : k); }} // phones send no key names
        onClick={() => { if (s.m !== 'insert') setS({ ...s, c: area.current!.selectionStart }); }}
        onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); return esc(); } if (s.m === 'insert' || e.ctrlKey || e.metaKey || e.altKey || e.key === 'Unidentified' || e.key === 'Tab' || e.nativeEvent.isComposing) return; e.preventDefault(); (s.m === 'line' ? line : press)(e.key); }} />
      <div className="vimbar"><span role="status">{s.m === 'line' ? ':' + s.cmd : s.m === 'insert' ? '-- INSERT --' : msg || 'Normal mode'}</span><button onClick={esc}>Esc</button></div>
      <p className="vimhelp"><Rich t={TIP[s.m]} /></p>
    </div>
  );
}
