import { CopySimple, Minus, Square, X } from '@phosphor-icons/react';
import type { PointerEvent, ReactNode } from 'react';
import { useOS, type Win } from '@/lib/os';
import { AppIcon } from './apps';

export default function Window({ win, title, children }: { win: Win; title: string; children: ReactNode }) {
  const os = useOS(), { app } = win, active = os.focused === app;
  // Drag to move or resize. The pressed element keeps the pointer, even over the web page in Firefox.
  const drag = (kind: 'move' | 'size') => (e: PointerEvent<HTMLElement>) => {
    if (e.button || os.small || (e.target as HTMLElement).closest('button')) return;
    const el = e.currentTarget, w = el.closest<HTMLElement>('.win')!, sx = os.toView(e.clientX), sy = os.toView(e.clientY), held = win.max || win.snap;
    const from = { left: w.offsetLeft, top: w.offsetTop, width: w.offsetWidth, height: w.offsetHeight }, old = held ? win.box : from; let moving = false;
    if (held && kind === 'move') { // pulled off its snapped place: back to its old size, still under the pointer
      const grab = (sx - from.left) / from.width; from.width = win.box?.width ?? Math.min(720, os.viewW * .6); from.height = win.box?.height ?? Math.min(480, os.viewH * .6);
      from.left = sx - grab * from.width;
    }
    el.setPointerCapture(e.pointerId);
    const move = (m: globalThis.PointerEvent) => {
      const dx = os.toView(m.clientX) - sx, dy = os.toView(m.clientY) - sy; if (!moving && Math.hypot(dx, dy) < 5) return; moving = true;
      if (kind === 'move') os.aim(os.toView(m.clientX), os.toView(m.clientY));
      os.place(app, kind === 'move' ? { ...from, left: from.left + dx, top: from.top + dy } : { ...from, width: from.width + dx, height: from.height + dy });
    };
    const end = (u: globalThis.PointerEvent) => {
      el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', end); el.removeEventListener('pointercancel', end);
      if (moving && kind === 'move') os.settle(app, old, u.type === 'pointercancel');
    };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  };
  // On phones: lessons and terminal share the screen, everything else is full size.
  let phone = '';
  if (os.small) {
    const pair = (app === 'lessons' || app === 'terminal') && (os.focused === 'lessons' || os.focused === 'terminal');
    const both = ['lessons', 'terminal'].every(a => os.wins.some(w => w.app === a && !w.min));
    phone = pair ? both ? app === 'lessons' ? ' top' : ' bottom' : ' full' : active ? ' full' : ' away';
  }
  return (
    <section className={`win ${app}${active ? ' active' : ''}${win.max ? ' max' : ''}${win.snap && !win.max ? ` snap-${win.snap}` : ''}${win.min ? ' min' : ''}${phone}`} aria-label={title} onPointerDownCapture={() => os.focus(app)}
      style={{ zIndex: win.z, ...(win.box && !win.max && !win.snap && !os.small ? { ...win.box, right: 'auto', bottom: 'auto' } : {}) }}>
      <header onPointerDown={drag('move')} onDoubleClick={() => os.update(app, { max: !win.max })}>
        <AppIcon app={app} size={16} /><h2>{title}</h2>
        <button aria-label={`Minimise ${title}`} onClick={() => os.update(app, { min: true })}><Minus size={16} weight="bold" /></button>
        <button className="wide" aria-label={`${win.max ? 'Restore' : 'Maximise'} ${title}`} onClick={() => os.update(app, { max: !win.max })}>{win.max ? <CopySimple size={16} weight="bold" /> : <Square size={14} weight="bold" />}</button>
        <button className="x" aria-label={`Close ${title}`} onClick={() => os.close(app)}><X size={16} weight="bold" /></button>
      </header>
      <div className="body">{children}</div>
      {!win.max && <i className="grip" onPointerDown={drag('size')} />}
    </section>
  );
}
