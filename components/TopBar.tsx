import { ArrowCounterClockwise, Check, CheckCircle, Monitor, SidebarSimple, SquaresFour } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { PARTS } from '@/lib/course';
import { SCALES, useOS } from '@/lib/os';
import { APPS } from './apps';

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 5000);
    return () => clearInterval(timer);
  }, []);
  return (
    <time dateTime={now.toISOString()}>
      <span>
        {now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}&ensp;
      </span>
      {now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
    </time>
  );
}

export default function TopBar() {
  const os = useOS();
  const reset = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [display, setDisplay] = useState(false);
  const part = os.lesson?.part ?? (os.course.unlocked ? 2 : 1);
  const dockLabel = os.dock ? 'Hide dock' : 'Show dock';
  useEffect(() => {
    if (!display) return;
    const close = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest('.display, [aria-label="Display"]')) setDisplay(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setDisplay(false);
      trigger.current?.focus();
    };
    addEventListener('pointerdown', close);
    addEventListener('keydown', escape);
    return () => {
      removeEventListener('pointerdown', close);
      removeEventListener('keydown', escape);
    };
  }, [display]);
  return (
    <header className="bar">
      <strong>
        Linux Lab<span>{os.focused ? APPS[os.focused].name : 'Desktop'}</span>
      </strong>
      <Clock />
      <div className="tray">
        <button ref={trigger} title="Display" aria-label="Display" aria-expanded={display} aria-haspopup="dialog" onClick={() => setDisplay(!display)}>
          <Monitor size={17} weight="bold" />
          <span>Display</span>
        </button>
        <button className="tidy" title={dockLabel} aria-label={dockLabel} onClick={() => os.toggleDock()}>
          <SidebarSimple size={17} weight="bold" />
          <span>{dockLabel}</span>
        </button>
        <button className="tidy" title="Tidy windows" aria-label="Tidy windows" onClick={() => os.tidy()}>
          <SquaresFour size={17} weight="bold" />
          <span>Tidy windows</span>
        </button>
        <button title="Reset files" aria-label="Reset files" onClick={() => reset.current?.showModal()}>
          <ArrowCounterClockwise size={17} weight="bold" />
          <span>Reset files</span>
        </button>
        <button className="progress" title={`Open Part ${part} lessons`} onClick={() => os.open('lessons')}>
          <CheckCircle size={17} weight="fill" />
          {os.course.count(part)}/{PARTS[part].length}
        </button>
      </div>
      {display && (
        <div className="menu display" role="dialog" aria-label="Display scale">
          <p>Scale</p>
          {SCALES.map((n) => (
            <button
              key={n}
              aria-pressed={os.scale === n}
              onClick={() => {
                os.setScale(n);
                setDisplay(false);
                trigger.current?.focus();
              }}
            >
              {n}%{os.scale === n && <Check size={16} weight="bold" />}
            </button>
          ))}
        </div>
      )}
      <dialog ref={reset} aria-labelledby="reset-title">
        <h2 id="reset-title">Reset files?</h2>
        <p>
          {os.lesson
            ? 'This restarts the current lesson and discards its file changes. Completed lessons stay saved.'
            : 'This discards all your free practice files and restores the original files. Completed lessons stay saved.'}
        </p>
        <form method="dialog">
          <button autoFocus>Cancel</button>
          <button className="go" onClick={() => os.reset()}>
            Reset files
          </button>
        </form>
      </dialog>
    </header>
  );
}
