// Runs every example and every task solution. Usage: node tests/teach.mjs
import { DOCS } from '../lib/docs.js';
import { CHAPTERS } from '../lib/lessons.js';
import { CMDS, explain, INT, Shell, STOP } from '../lib/shell.js';
import { PART2 } from '../lib/part2.js';
import { TEACH } from '../lib/teach.js';
let bad = 0, asks = [], ints = 0, stop = INT, opened = []; const fail = (...a) => { bad++; console.log('FAIL', ...a); };
const io = { write() {}, ask: async p => /yes\/no/.test(p) ? 'yes' : /'s password/.test(p) ? 'penguin' : /passphrase/.test(p) ? '' : /Overwrite/.test(p) ? 'y' : asks.length ? asks.shift() : null, sleep: async () => { if (ints-- > 0) throw stop; }, page: async () => {}, clear() {}, exit() {}, open: (...a) => opened.push(a) };
const make = l => { const sh = new Shell(io); l.setup?.(sh); if (l.firefox) sh.procs.push({ pid: 4512, u: 'user', cpu: 3, mem: 4, c: '/usr/lib/firefox/firefox-bin' }); return sh; };
const lessons = [...CHAPTERS, ...PART2].flatMap(c => c[1]), right = [0, 0, 0];
for (const l of lessons) {
  const t = l.steps ? l : TEACH[l.id]; if (!t) { fail('no teaching for', l.id); continue; }
  const [, answers, r] = t.quiz; if (!answers[r]) fail('quiz', l.id); right[r]++;
  const sh = make(l), base = sh.back.length, home = async () => { while (sh.back.length > base) await sh.run('exit'); await sh.run('cd ~'); };
  for (const [head, , ex, out] of t.steps) if (ex) {
    await home(); let text = '';
    for (const line of ex.split('\n')) { asks = ['n']; ints = 0; const e = await sh.run(line); text += e.text; if (e.code && !(e.code === 1 && line.startsWith('grep')) && !['trash', 'diff', 'errors', 'exit-codes'].includes(l.id) && !out) fail(l.id, line, e.text); }
    if (process.argv[2] === l.id || (process.argv[2] === 'part2' && l.steps)) console.log(`-- ${head}\n${out ?? text}`);
  }
  // Pressing every Try button must not finish a task, or make one impossible.
  const run = async (sh) => { for (const task of l.tasks) {
    if (task.ok(await sh.run('true'))) fail('done too early:', l.id, task.say);
    asks = l.id === 'rm' ? ['y'] : l.id === 'python' ? ['7 * 6'] : []; ints = l.id === 'ctrl-c' || /^sleep 300|tail -f/.test(task.sol) ? 1 : 0; stop = l.id === 'jobs' ? STOP : INT; let ok = false, last = '';
    for (const s of task.sol.split('\n')) { const e = await sh.run(s.replace('%1', () => '%' + sh.jobs.at(-1)?.id)); e.recalled = l.id === 'history'; if (l.id === 'nano' || l.id === 'vim') e.saved = opened.at(-1)[1]; last = e.text.slice(-200); if (task.ok(e)) ok = true; }
    if (!ok) fail('solution rejected:', l.id, task.say, JSON.stringify(last));
  } };
  await run(make(l)); await home(); await run(sh);
}
for (const k in DOCS) if (!CMDS[k] || explain(DOCS[k].ex).some(p => p.kind === 'unk')) fail('docs', k);
console.log(`${lessons.length} lessons, right answers per position ${right}, problems ${bad}`); process.exit(bad ? 1 : 0);
