'use client';
import { ArrowCounterClockwise, CheckCircle, Power, SidebarSimple, SquaresFour } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { PARTS } from '@/lib/course';
import { HOME, useOS, type App, type Win } from '@/lib/os';
import { APPS, AppIcon } from './apps';
import FilesApp, { FileIcon, openLine } from './FilesApp';
import LessonsApp from './LessonsApp';
import { BrowserApp, EditorApp, ManualApp, MonitorApp } from './SmallApps';
import TerminalApp from './TerminalApp';
import Window from './Window';

const VIEWS: Record<App, () => React.ReactNode> = { lessons: LessonsApp, terminal: TerminalApp, files: FilesApp, manual: ManualApp, monitor: MonitorApp, editor: EditorApp, browser: BrowserApp };
const DOCK: App[] = ['lessons', 'terminal', 'files', 'manual', 'monitor', 'editor', 'browser'];

export default function Desktop() {
  const os = useOS(), [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const icons = Object.entries(os.sh.on('linux', () => os.sh.get(HOME + '/Desktop'))?.c ?? {}).filter(([k]) => k[0] !== '.');
  const title = (w: Win) => w.app === 'terminal' ? os.lesson ? `Terminal: ${os.lesson.title}` : 'Terminal' : w.app === 'files' && os.sh.host !== 'linux' ? `Files on ${os.sh.host}` : w.app === 'editor' ? (os.vim ? 'vim: ' : '') + (os.file.split('/').pop() || 'Text editor') : APPS[w.app].name;
  const free = (kind: 'file' | 'folder') => { const d = os.sh.get(HOME + '/Desktop')?.c ?? {}; let n = `new-${kind}`, i = 2; while (d[n]) n = `new-${kind}-${i++}`; return `~/Desktop/${n}`; };
  const run = (line: string) => { setMenu(null); os.type(line, true); };
  return (
    <div className={os.dock ? 'desk' : 'desk dockless'} onContextMenu={e => { if (e.target === e.currentTarget) { e.preventDefault(); setMenu({ x: Math.min(e.clientX, innerWidth - 300), y: Math.min(e.clientY, innerHeight - 180) }); } }} onPointerDown={e => { if (!(e.target as HTMLElement).closest('.menu')) setMenu(null); }}>
      <TopBar />
      <i className="edge" />
      <nav className="dock" aria-label="Apps">{DOCK.map(a => { const w = os.win(a); return <button key={a} aria-label={APPS[a].name} className={w ? 'on' : ''} onClick={() => w && !w.min && os.focused === a && !os.small ? os.update(a, { min: true }) : os.launch(a)}><AppIcon app={a} /><span className="label">{APPS[a].name}</span></button>; })}</nav>
      <div className="icons">{icons.map(([k, n]) => <button key={k} className={os.fresh.has(n) ? 'fresh' : ''} onClick={e => { if (e.detail === 0) os.type(openLine(`${HOME}/Desktop/${k}`, n), true); }} onDoubleClick={() => { if (n.t === 'd') os.show('files', `${HOME}/Desktop/${k}`); else os.type(openLine(`${HOME}/Desktop/${k}`, n), true); }}><FileIcon name={k} node={n} px={52} /><span>{k}</span></button>)}</div>
      {os.wins.map(w => { const V = VIEWS[w.app]; return <Window key={w.app} win={w} title={title(w)}><V /></Window>; })}
      {os.ghost && <div className={`ghost snap-${os.ghost}`} style={{ zIndex: Math.max(...os.wins.map(w => w.z)) - 1 }} />}
      {menu && <div className="menu" style={{ left: menu.x, top: menu.y }}><button onClick={() => run(`mkdir ${free('folder')}`)}>New folder<code>mkdir</code></button><button onClick={() => run(`touch ${free('file')}`)}>New file<code>touch</code></button><button onClick={() => { setMenu(null); os.open('terminal'); }}>Open terminal</button></div>}
      {os.screen === 'panic' && <div className="panic" role="alert"><pre>{'[  142.318842] Kernel panic - not syncing: No working init found.\n[  142.318901] Every program and file on this system is gone.'}</pre><p>That is what <code>rm -r /</code> does. On a real computer there is no way back from here. In this one, there is.</p><button className="go" autoFocus onClick={() => os.boot(true)}><Power size={20} weight="bold" />Restart</button></div>}
      {os.screen === 'boot' && <div className="panic boot" role="status"><pre>{'[  OK  ] Mounted practice disk.\n[  OK  ] Started network service.\n[  OK  ] Started desktop.\n'}</pre></div>}
    </div>
  );
}

function TopBar() {
  const os = useOS(), [now, setNow] = useState(() => new Date()), part = os.lesson?.part ?? (os.course.unlocked ? 2 : 1);
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 5000); return () => clearInterval(t); }, []);
  return (
    <header className="bar"><strong>{os.focused ? APPS[os.focused].name : 'Desktop'}</strong>
      <time>{now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}&ensp;{now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</time>
      <div><button className="tidy" title={os.dock ? 'Hide dock' : 'Show dock'} aria-label={os.dock ? 'Hide dock' : 'Show dock'} onClick={() => os.toggleDock()}><SidebarSimple size={18} weight={os.dock ? 'fill' : 'bold'} /><span>{os.dock ? 'Hide dock' : 'Show dock'}</span></button><button className="tidy" title="Tidy windows" aria-label="Tidy windows" onClick={() => os.tidy()}><SquaresFour size={18} weight="fill" /><span>Tidy windows</span></button><button title="Reset files" aria-label="Reset files" onClick={() => os.reset()}><ArrowCounterClockwise size={18} weight="bold" /><span>Reset files</span></button><button onClick={() => os.open('lessons')}><CheckCircle size={18} weight="fill" />{os.course.count(part)}/{PARTS[part].length}</button></div></header>
  );
}
