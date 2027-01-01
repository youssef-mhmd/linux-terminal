import { CheckCircle, XCircle } from '@phosphor-icons/react';
import { useState } from 'react';
import { LESSONS, os, PARTS } from '@/lib/os';
import type { Question } from '@/lib/teach';
import { Rich } from './apps';

export function Ask({ q, onRight, onFirst }: { q: Question; onRight?: () => void; onFirst?: (right: boolean) => void }) {
  const [text, answers, right, why] = q, [tried, setTried] = useState<number[]>([]), won = tried.includes(right);
  const pick = (i: number) => { if (won || tried.includes(i)) return; if (!tried.length) onFirst?.(i === right); setTried([...tried, i]); if (i === right) onRight?.(); };
  return (
    <div className="ask"><p><Rich t={text} /></p>
      <div className="answers">{answers.map((a, i) => { const t = tried.includes(i); return <button key={i} className={t ? i === right ? 'right' : 'wrong' : ''} aria-disabled={won || t} onClick={() => pick(i)}><span><Rich t={a} /></span>{t && (i === right ? <CheckCircle size={20} weight="fill" aria-label="Right" /> : <XCircle size={20} weight="fill" aria-label="Wrong" />)}</button>; })}</div>
      <p className="why" role="status">{won ? <Rich t={why} /> : tried.length ? 'Not quite. Have another go.' : ''}</p></div>
  );
}

// Ten questions from across the course. Only the first answer to each one scores.
const deal = () => (os.unlocked ? LESSONS : PARTS[1]).map(l => ({ l, k: Math.random() })).sort((a, b) => a.k - b.k).slice(0, 10).map(x => x.l);
export default function Quiz({ go }: { go: (id: string) => void }) {
  const [set, setSet] = useState(deal), [at, setAt] = useState(0), [score, setScore] = useState(0), [ready, setReady] = useState(false), [missed, setMissed] = useState<typeof set>([]);
  if (at === set.length) return (
    <div className="scroll pad quiz"><div className="score"><b>{score}/{set.length}</b><p>{score === set.length ? 'Every one right the first time.' : 'These lessons are worth another look:'}</p></div>
      {missed.map(l => <button className="again" key={l.id} onClick={() => go(l.id)}><span>{l.title}</span><code>{l.name ?? l.cmd}</code></button>)}
      <button className="go" onClick={() => { setSet(deal()); setAt(0); setScore(0); setMissed([]); setReady(false); }}>New quiz</button></div>
  );
  const l = set[at];
  return (
    <div className="scroll pad quiz"><h3>Question {at + 1} of {set.length}</h3>
      <Ask key={l.id} q={l.quiz} onFirst={ok => ok ? setScore(score + 1) : setMissed([...missed, l])} onRight={() => setReady(true)} />
      <button className="go" disabled={!ready} onClick={() => { setAt(at + 1); setReady(false); }}>{at + 1 === set.length ? 'See score' : 'Next question'}</button></div>
  );
}
