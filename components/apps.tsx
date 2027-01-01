import { BookOpenText, Browser, ChartBar, FolderSimple, GraduationCap, NotePencil, TerminalWindow, type Icon } from '@phosphor-icons/react';
import type { App } from '@/lib/os';

export const APPS: Record<App, { name: string; icon: Icon; color: string }> = {
  lessons: { name: 'Lessons', icon: GraduationCap, color: '#d9482a' },
  terminal: { name: 'Terminal', icon: TerminalWindow, color: '#33667a' },
  files: { name: 'Files', icon: FolderSimple, color: '#2b86a0' },
  manual: { name: 'Commands', icon: BookOpenText, color: '#c98a14' },
  monitor: { name: 'System monitor', icon: ChartBar, color: '#3f7f68' },
  editor: { name: 'Text editor', icon: NotePencil, color: '#5c6f77' },
  browser: { name: 'Firefox', icon: Browser, color: '#d8691c' },
};
export const AppIcon = ({ app, size = 28 }: { app: App; size?: number }) => {
  const { icon: I, color } = APPS[app];
  return <span className="appicon" style={{ background: color }}><I size={size} weight="fill" /></span>;
};
// Text with `code` marks.
export const Rich = ({ t }: { t: string }) => <>{t.split('`').map((s, i) => i % 2 ? <code key={i}>{s}</code> : s)}</>;
