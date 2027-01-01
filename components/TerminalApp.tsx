import { CaretDown, Lightbulb } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { useOS } from '@/lib/os';
import Anatomy from './Anatomy';

export default function TerminalApp() {
  const { term } = useOS();
  const box = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(true);
  useEffect(() => {
    box.current?.append(term.root);
    term.end();
    if (matchMedia('(hover: hover)').matches) term.input.focus({ preventScroll: true });
  }, [term]);
  return (
    <div className="termwrap">
      <div className="termbox" ref={box} />
      <div className="live">
        <button aria-expanded={expanded} aria-controls="guide" onClick={() => setExpanded(!expanded)}>
          <Lightbulb size={18} weight="duotone" />
          Command guide
          <CaretDown size={16} weight="bold" />
        </button>
        <div id="guide" hidden={!expanded} aria-live="polite">
          <Anatomy />
        </div>
      </div>
    </div>
  );
}
