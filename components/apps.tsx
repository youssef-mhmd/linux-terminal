import {
  BookOpenText,
  Pulse,
  FolderSimple,
  GraduationCap,
  NotePencil,
  Terminal,
  GlobeHemisphereWest,
  type Icon,
} from '@phosphor-icons/react';
import type { App } from '@/lib/os';

export const APPS: Record<App, { name: string; icon: Icon; color: string }> = {
  lessons: { name: 'Lessons', icon: GraduationCap, color: '#7546ee' },
  terminal: { name: 'Terminal', icon: Terminal, color: '#171623' },
  files: { name: 'Files', icon: FolderSimple, color: '#2185ee' },
  manual: { name: 'Commands', icon: BookOpenText, color: '#f19119' },
  monitor: { name: 'System monitor', icon: Pulse, color: '#099968' },
  editor: { name: 'Text editor', icon: NotePencil, color: '#4b6ad5' },
  browser: { name: 'Firefox', icon: GlobeHemisphereWest, color: '#f44552' },
};
export const AppIcon = ({ app, size = 30 }: { app: App; size?: number }) => {
  const { icon: I, color } = APPS[app];
  const filled = app === 'files' || app === 'lessons' || app === 'manual';
  return (
    <span aria-hidden="true" className="appicon" style={{ backgroundColor: color }}>
      <I size={size} weight={filled ? 'fill' : 'bold'} />
    </span>
  );
};
// Text with `code` marks.
export const Rich = ({ t }: { t: string }) => (
  <>{t.split('`').map((s, i) => (i % 2 ? <code key={i}>{s}</code> : s))}</>
);
