import { ArrowLeft, ArrowRight, CaretLeft, CheckCircle, Circle, Lightbulb, ListChecks, Lock, Play, Warning } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { DOCS } from '@/lib/docs';
import { CHAPTERS, type Lesson } from '@/lib/lessons';
import { PART2 } from '@/lib/part2';
import { LESSONS, PARTS, sample, useOS } from '@/lib/os';
import { Rich } from './apps';
import Quiz, { Ask } from './Quiz';

export default function LessonsApp() {
  const os = useOS(), [view, setView] = useState<'lesson' | 'list' | 'quiz'>('lesson'), l = os.lesson, tasks = useRef<HTMLDivElement>(null);
  const go = (id: string) => { os.start(id); setView('lesson'); os.focus('terminal'); if (matchMedia('(hover: hover)').matches) os.term.input.focus({ preventScroll: true }); };
  if (!l) return null;
  const at = LESSONS.indexOf(l), prev = LESSONS[at - 1], fin = os.step === l.tasks.length, n = os.count(l.part), all = PARTS[l.part].length;
  // After the last lesson of Part 1 comes Part 2, or whatever was skipped on the way.
  const after = LESSONS[at + 1], next = after?.part === 2 && !os.unlocked ? PARTS[1].find(x => x !== l && !os.done.has(x.id)) : after, opens = next?.part === 2 && l.part === 1;
  return (
    <div className="lessons">
      <div className="lbar">
        <button onClick={() => setView(view === 'lesson' ? 'list' : 'lesson')}>{view === 'lesson' ? <ListChecks size={18} weight="bold" /> : <CaretLeft size={18} weight="bold" />}{view === 'lesson' ? 'All lessons' : 'Back to lesson'}</button>
        <span>Part {l.part}: {n} of {all} done</span>
        <div className="meter"><i style={{ width: `${n / all * 100}%` }} /></div>
      </div>
      {view === 'quiz' && <Quiz go={go} />}
      {view === 'list' && (
        <div className="scroll toc"><button className="go" onClick={() => setView('quiz')}>Take a quiz: 10 questions</button>
          {([[1, 'Everyday Linux', CHAPTERS], [2, 'Professional Linux', PART2]] as const).map(([part, title, chapters]) => { const shut = part === 2 && !os.unlocked; return (
            <div key={part} className={shut ? 'part shut' : 'part'}><h2>{shut && <Lock size={20} weight="fill" aria-label="Locked" />}Part {part}: {title}</h2><p>{shut ? `Finish Part 1 to unlock. ${os.count(1)} of ${PARTS[1].length} done.` : `${os.count(part)} of ${PARTS[part].length} done`}</p>
              {chapters.map(([name, ls]) => shut ? <div className="soon" key={name}><span>{name}</span><span>{ls.length} lessons</span></div> : <section key={name}><h3>{name}</h3>{ls.map(x => (
                <button key={x.id} aria-current={x.id === l.id} onClick={() => go(x.id)}>{os.done.has(x.id) ? <CheckCircle size={20} weight="fill" className="ok" aria-label="Done" /> : <Circle size={20} aria-label="Not done" />}<span>{x.title}</span><code>{x.name ?? x.cmd}</code></button>))}</section>)}</div>); })}
        </div>
      )}
      {view === 'lesson' && <><LessonBody key={l.id} tasks={tasks} />
        <div className={'fin' + (fin ? ' yes' : '')}>
          <button className="nav" aria-label={prev ? `Previous lesson: ${prev.title}` : 'Previous lesson'} disabled={!prev} onClick={() => prev && go(prev.id)}><ArrowLeft size={18} weight="bold" /></button>
          <button className="jump" onClick={() => tasks.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })}>{fin ? opens ? 'Part 1 finished' : next ? 'Nice work' : 'Course finished' : `Tasks: ${os.step} of ${l.tasks.length}`}</button>
          {next ? <button className={fin ? 'go' : 'nav'} aria-label={`Next lesson: ${next.title}`} onClick={() => go(next.id)}>{fin && (opens ? 'Start Part 2' : next.title)}<ArrowRight size={18} weight="bold" /></button> : <button className={fin ? 'go' : 'nav'} onClick={() => os.close('lessons')}>Practise freely</button>}
        </div></>}
    </div>
  );
}

function LessonBody({ tasks }: { tasks: React.RefObject<HTMLDivElement | null> }) {
  const os = useOS(), l = os.lesson!, docs = (l.docs ?? [l.cmd]).map(n => ({ n, ...DOCS[n] })), extra = !l.what;
  return (
    <div className="scroll lesson">
      <div className="hero"><p>{l.chapter}</p><h3>{l.title}</h3><b>{l.name ?? l.cmd}</b></div>
      <div className="pad">
        <div>{l.what ? <p className="what"><Rich t={l.what} /></p> : docs.map(d => <p className="what" key={d.n}>{docs.length > 1 && <code>{d.n}</code>} {docs.length > 1 ? d.d[0].toLowerCase() + d.d.slice(1) : d.d}.</p>)}</div>
        {l.steps.map(([h, text, ex, out]) => <section key={h} className="step"><h4><Rich t={h} /></h4><p><Rich t={text} /></p>{ex && <Example lines={ex} given={out} setup={l.setup} />}</section>)}
        {extra && docs.map(d => d.warn && <p className="warn" key={d.n}><Warning size={20} weight="fill" /><span><Rich t={d.warn} /></span></p>)}
        {extra && docs.map(d => d.tip && <p className="tip" key={d.n}><Lightbulb size={20} weight="fill" /><span><Rich t={d.tip} /></span></p>)}
        <div className="best"><h4>Best used for</h4>{l.use ? <p><Rich t={l.use} /></p> : docs.map(d => <p key={d.n}>{docs.length > 1 && <><code>{d.n}</code> </>}<Rich t={d.use} /></p>)}</div>
        {extra && docs.map(d => d.f && <section key={d.n}><h4>{docs.length > 1 && <><code>{d.n}</code> </>}options at a glance</h4><dl className="opts">{Object.entries(d.f).map(([k, v]) => <div key={k}><dt>{k.length > 1 ? k : '-' + k}</dt><dd><Rich t={v} /></dd></div>)}</dl></section>)}
        <section><h4>Quick check</h4><Ask q={l.quiz} /></section>
        <div className="tasks" ref={tasks}><h4>Your turn</h4>
          <ol>{l.tasks.map((x, i) => <li key={i} className={i < os.step ? 'done' : i === os.step ? 'now' : ''}>{i < os.step ? <CheckCircle size={24} weight="fill" aria-label="Done" /> : <Circle size={24} weight="bold" aria-hidden />}<div><p><Rich t={x.say} /></p>{i === os.step && <Help key={i} hint={x.hint} sol={x.sol} />}</div></li>)}</ol>
        </div>
      </div>
    </div>
  );
}

function Example({ lines, given, setup }: { lines: string; given?: string; setup?: Lesson['setup'] }) {
  const os = useOS(), [out, setOut] = useState(given ?? lines.split('\n').map(l => '$ ' + l).join('\n'));
  useEffect(() => { let on = true; if (!given) void sample(lines, setup).then(s => { if (on) setOut(s); }); return () => { on = false; }; }, [lines, given, setup]);
  return (
    <div className="ex"><pre tabIndex={0} aria-label="Example">{out.split('\n').map((s, i) => /^(\$|>>>) /.test(s) ? <b key={i}>{s + '\n'}</b> : <span key={i}>{s + '\n'}</span>)}</pre>
      <button onClick={() => void os.tryIt(lines)}><Play size={16} weight="fill" />Try it yourself</button></div>
  );
}

function Help({ hint, sol }: { hint?: string; sol: string }) {
  const [open, setOpen] = useState<'hint' | 'sol' | null>(null);
  return <div className="help">{hint && <button onClick={() => setOpen('hint')}>Hint</button>}<button onClick={() => setOpen('sol')}>Show answer</button>{open === 'hint' && hint && <p><Rich t={hint} /></p>}{open === 'sol' && <pre>{sol}</pre>}</div>;
}
