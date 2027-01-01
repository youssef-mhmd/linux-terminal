import { useEffect, useRef } from 'react';
import { DOCS } from '@/lib/docs';
import { useOS } from '@/lib/os';
import { explain } from '@/lib/shell';
import Anatomy from './Anatomy';
import { Rich } from './apps';

export default function TerminalApp() {
  const os = useOS(), box = useRef<HTMLDivElement>(null), term = os.term;
  useEffect(() => {
    box.current?.append(term.root); term.end();
    if (matchMedia('(hover: hover)').matches) term.input.focus({ preventScroll: true });
  }, [term]);
  const names = explain(os.line, os.sh.alias).flatMap(p => p.name ? [p.name] : []), n = names.find(x => x !== 'sudo') ?? names[0];
  return (
    <div className="termwrap"><div className="termbox" ref={box} />
      <div className="live" aria-live="polite">{os.line ? <><Anatomy line={os.line} alias={os.sh.alias} />{n && <p><strong>Best for</strong> <Rich t={DOCS[n].use} /></p>}</> : <p>Start typing. Each part of your command is explained here.</p>}</div>
    </div>
  );
}
