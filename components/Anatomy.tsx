import { explain } from '@/lib/shell';
import { Rich } from './apps';

// A command taken apart: every piece with its meaning underneath.
export default function Anatomy({ line, alias }: { line: string; alias?: Record<string, string> }) {
  return <div className="anatomy">{explain(line, alias).map((p, i) => <div key={i} className={'bit ' + p.kind}><b>{p.raw}</b><span><Rich t={p.text} /></span></div>)}</div>;
}
