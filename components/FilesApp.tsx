import { ArrowUp, File, FileCode, FileText, Folder, House, Terminal } from '@phosphor-icons/react';
import { useState } from 'react';
import { HOME, useOS } from '@/lib/os';
import { human, mode, size, type FsNode } from '@/lib/shell';

const quote = (s: string) => /^[\w./~-]+$/.test(s) ? s : `'${s.replaceAll("'", "'\\''")}'`;
const tilde = (p: string) => p === HOME ? '~' : p.startsWith(HOME + '/') ? '~' + p.slice(HOME.length) : p;
export const FileIcon = ({ name, node, px = 48 }: { name: string; node: FsNode; px?: number }) => {
  const I = node.t === 'd' ? Folder : /\.(sh|js|html|css)$/.test(name) ? FileCode : /\.(txt|log|md)$/.test(name) ? FileText : File;
  return <I size={px} weight="fill" className={node.t === 'd' ? 'fold' : node.m & 0o111 ? 'file run' : 'file'} />;
};
// Opening something also shows how you would do it by typing.
export const openLine = (path: string, n: FsNode) => n.t === 'd' ? `cd ${tilde(path) === '~' ? '~' : tilde(path).startsWith('~/') ? '~/' + quote(tilde(path).slice(2)) : quote(path)}` : `${/\.html$/.test(path) ? 'firefox' : 'nano'} ${tilde(path).startsWith('~/') ? '~/' + quote(tilde(path).slice(2)) : quote(path)}`;

export default function FilesApp() {
  const os = useOS(), [pick, setPick] = useState(''), [hidden, setHidden] = useState(false);
  const dir = os.sh.get(os.folder), ok = dir?.t === 'd' && os.sh.can(dir, 4);
  const path = (k: string) => (os.folder === '/' ? '' : os.folder) + '/' + k;
  const items = ok ? Object.entries(dir.c).filter(([k]) => hidden || k[0] !== '.').map(([k, n]) => [k, n.t === 'l' ? os.sh.get(path(k)) ?? n : n] as const).sort(([a, x], [b, y]) => x.t === y.t ? a.localeCompare(b) : x.t === 'd' ? -1 : 1) : [];
  const sel = items.find(x => x[0] === pick)?.[1];
  const open = (k: string, n: FsNode) => { if (n.t === 'd') { setPick(''); os.show('files', path(k)); } else os.type(openLine(path(k), n), true); };
  const line = sel ? openLine(path(pick), sel) : `ls ${hidden ? '-a ' : ''}${tilde(os.folder)}`;
  return (
    <div className="files">
      <div className="tools">
        <button aria-label="Up one level" disabled={os.folder === '/'} onClick={() => { setPick(''); os.show('files', os.sh.abs(os.folder + '/..')); }}><ArrowUp size={18} weight="bold" /></button>
        <button aria-label="Home" onClick={() => { setPick(''); os.show('files', HOME); }}><House size={18} weight="bold" /></button>
        <b>{tilde(os.folder)}</b>
        <label><input type="checkbox" checked={hidden} onChange={e => setHidden(e.target.checked)} /> Hidden files</label>
      </div>
      <div className="grid" onClick={e => { if (e.target === e.currentTarget) setPick(''); }}>
        {items.map(([k, n]) => <button key={k} className={(k === pick ? 'sel ' : '') + (os.fresh.has(n) ? 'fresh' : '')} onClick={e => { if (e.detail === 0 || os.small) open(k, n); else setPick(k); }} onDoubleClick={() => open(k, n)}><FileIcon name={k} node={n} /><span>{k}</span></button>)}
        {!items.length && <p>{ok ? 'This folder is empty.' : 'You do not have permission to look in here.'}</p>}
      </div>
      <div className="status"><span>{sel ? `${mode(sel)}  ${sel.o}  ${sel.t === 'd' ? Object.keys(sel.c).length + ' items' : human(sel.big ?? size(sel.d)) + ((sel.big ?? size(sel.d)) < 1024 ? ' bytes' : '')}` : `${items.length} item${items.length === 1 ? '' : 's'}`}</span>
        <button title="Run this in the terminal" onClick={() => os.type(line)}><Terminal size={16} weight="bold" /><code>{line}</code></button></div>
    </div>
  );
}
