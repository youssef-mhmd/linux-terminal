// Turns tokens into a tree: lists of pipelines, with if, for, while, case, functions and groups.
export const MORE = { more: true }; // thrown when the input stops half way, so the terminal can ask for the next line
const CLOSERS = new Set(['then', 'fi', 'elif', 'else', 'do', 'done', 'esac', '}']);
export function parse(toks, alias = {}) {
  let i = 0; const peek = () => toks[i], syn = t => `syntax error near unexpected token '${t?.raw === '\n' ? 'newline' : t?.raw ?? 'newline'}'`;
  const nl = () => { while (peek()?.op === '\n') i++; };
  const expect = x => { nl(); if (!peek()) throw MORE; if (!peek().w || peek().raw !== x) throw syn(peek()); i++; };
  const word = () => { const t = toks[i++]; if (!t) throw MORE; if (!t.w) throw syn(t); return t; };
  function list(stops = []) {
    const items = [];
    for (;;) {
      nl(); const t = peek(); if (!t) { if (stops.length) throw MORE; return items; } if (stops.includes(t.raw)) return items;
      const pipe = [command()]; while (peek()?.op === '|') { i++; nl(); pipe.push(command()); }
      const o = peek()?.op; let sep = ';'; if (o && [';', '&', '&&', '||', '\n'].includes(o)) { i++; sep = o === '\n' ? ';' : o; if (o === '&&' || o === '||') { nl(); if (!peek()) throw MORE; } } else if (peek() && !stops.includes(peek().raw)) throw syn(peek());
      items.push({ pipe, sep });
    }
  }
  const body = stops => { const l = list(stops); if (!l.length) throw syn(peek()); return l; };
  const redirs = n => { n.r = []; while (peek()?.op && /[<>]/.test(peek().op)) { const op = toks[i++].op; if (op === '2>&1') { n.r.push({ op }); continue; } if (!peek()?.w) throw syn(peek()); n.r.push({ op, to: toks[i++] }); } return n; };
  function command() {
    const t = peek(); if (!t) throw MORE; if (t.op && !/[<>]/.test(t.op)) throw syn(t); const raw = t.raw;
    if (raw === '!') { i++; const c = command(); c.not = !c.not; return c; }
    if (CLOSERS.has(raw)) throw syn(t);
    if (raw === 'if') { i++; const n = { kind: 'if', clauses: [], els: null }; let k; do { const c = body(['then']); expect('then'); n.clauses.push([c, body(['elif', 'else', 'fi'])]); k = toks[i++].raw; } while (k === 'elif'); if (k === 'else') { n.els = body(['fi']); expect('fi'); } return redirs(n); }
    if (raw === 'while' || raw === 'until') { i++; const cond = body(['do']); expect('do'); const b = body(['done']); expect('done'); return redirs({ kind: 'while', until: raw === 'until', cond, body: b }); }
    if (raw === 'for') { i++; const name = word().raw; let words = null; nl(); if (peek()?.raw === 'in') { i++; words = []; while (peek()?.w) words.push(toks[i++]); } if (peek()?.op === ';') i++; expect('do'); const b = body(['done']); expect('done'); return redirs({ kind: 'for', name, words, body: b }); }
    if (raw === 'case') { i++; const n = { kind: 'case', word: word(), arms: [] }; expect('in'); for (;;) { nl(); if (!peek()) throw MORE; if (peek().raw === 'esac') { i++; return redirs(n); } const pats = []; for (;;) { const p = word(), end = p.raw.endsWith(')'); if (end) { const last = p.w.at(-1); pats.push({ w: [...p.w.slice(0, -1), { ...last, s: last.s.slice(0, -1) }] }); break; } pats.push(p); if (peek()?.op !== '|') throw syn(peek()); i++; } n.arms.push([pats, list([';;', 'esac'])]); if (peek()?.op === ';;') i++; } }
    if (raw === '{') { i++; const b = body(['}']); expect('}'); return redirs({ kind: 'group', body: b }); }
    if (/^[\w-]+\(\)$/.test(raw) || raw === 'function') { i++; const name = raw === 'function' ? word().raw.replace('()', '') : raw.slice(0, -2); nl(); return { kind: 'fn', name, body: command(), r: [] }; }
    const c = { w: [], r: [] };
    for (let x; (x = peek()) && (x.w || /[<>]/.test(x.op));) {
      if (x.op) { c.r.push(...redirs({}).r); continue; }
      const al = !c.w.length && !x.aliased && Object.hasOwn(alias, x.raw) && alias[x.raw]; if (al) { const y = al(); if (y[0]) y[0].aliased = 1; toks.splice(i, 1, ...y); continue; }
      c.w.push(x); i++;
    }
    return c;
  }
  return list();
}
