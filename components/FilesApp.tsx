import { ArrowUp, House, Terminal } from '@phosphor-icons/react';
import { useState } from 'react';
import { HOME, useOS } from '@/lib/os';
import { human, mode, size, type FsNode } from '@/lib/shell';

const quote = (s: string) => (/^[\w./~-]+$/.test(s) ? s : `'${s.replaceAll("'", "'\\''")}'`);
const tilde = (p: string) => (p === HOME ? '~' : p.startsWith(HOME + '/') ? '~' + p.slice(HOME.length) : p);
export function FileIcon({ name, node, px = 46 }: { name: string; node: FsNode; px?: number }) {
  const code = /\.(sh|js|html|css)$/.test(name);
  return (
    <svg width={px} height={px} viewBox="0 0 48 48" aria-hidden="true">
      {node.t === 'd' ? (
        <>
          <path fill="#3679dc" d="M2 11q0-4 4-4h11l6 5h19q4 0 4 4v20H2z" />
          <rect x="5" y="14" width="38" height="14" rx="2" fill="#e0f4ff" />
          <rect x="2" y="16" width="44" height="25" rx="4" fill="#4598f9" />
          <rect x="2" y="16" width="44" height="23" rx="4" fill="#65b4ff" />
          <path fill="#8acdff" d="M2 20q0-4 4-4h36q4 0 4 4l-2-1H4z" />
        </>
      ) : (
        <>
          <path
            fill="#fcfdff"
            stroke="#bdc7dc"
            strokeWidth="1.4"
            d="M8 6q0-3 3-3h17l12 12v27q0 3-3 3H11q-3 0-3-3z"
          />
          <path fill="#d6dfee" d="M28 3v9q0 3 3 3h9z" />
          {code || node.m & 0o111 ? (
            <path
              d="M19 21l-6 5 6 5m10-10 6 5-6 5m-3-13-4 16"
              fill="none"
              stroke="#7755dc"
              strokeWidth="2.4"
            />
          ) : (
            <path
              d="M15 21h18M15 27h18M15 33h12"
              stroke="#94a2bd"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          )}
        </>
      )}
    </svg>
  );
}
// Opening something also shows how you would do it by typing.
export const openLine = (path: string, n: FsNode) =>
  n.t === 'd'
    ? `cd ${tilde(path) === '~' ? '~' : tilde(path).startsWith('~/') ? '~/' + quote(tilde(path).slice(2)) : quote(path)}`
    : `${/\.html$/.test(path) ? 'firefox' : 'nano'} ${tilde(path).startsWith('~/') ? '~/' + quote(tilde(path).slice(2)) : quote(path)}`;

export default function FilesApp() {
  const os = useOS(),
    [pick, setPick] = useState(''),
    [hidden, setHidden] = useState(false);
  const dir = os.sh.get(os.folder),
    ok = dir?.t === 'd' && os.sh.can(dir, 4);
  const path = (k: string) => (os.folder === '/' ? '' : os.folder) + '/' + k;
  const items = ok
    ? Object.entries(dir.c)
        .filter(([k]) => hidden || k[0] !== '.')
        .map(([k, n]) => [k, n.t === 'l' ? (os.sh.get(path(k)) ?? n) : n] as const)
        .sort(([a, x], [b, y]) => (x.t === y.t ? a.localeCompare(b) : x.t === 'd' ? -1 : 1))
    : [];
  const sel = items.find((x) => x[0] === pick)?.[1];
  const open = (k: string, n: FsNode) => {
    if (n.t === 'd') {
      setPick('');
      os.show('files', path(k));
    } else os.type(openLine(path(k), n), true);
  };
  const line = sel ? openLine(path(pick), sel) : `ls ${hidden ? '-a ' : ''}${tilde(os.folder)}`;
  return (
    <div className="files">
      <div className="tools">
        <button
          aria-label="Up one level"
          disabled={os.folder === '/'}
          onClick={() => {
            setPick('');
            os.show('files', os.sh.abs(os.folder + '/..'));
          }}
        >
          <ArrowUp size={18} weight="bold" />
        </button>
        <button
          aria-label="Home"
          onClick={() => {
            setPick('');
            os.show('files', HOME);
          }}
        >
          <House size={18} weight="bold" />
        </button>
        <b title={os.folder}>{os.folder === HOME ? 'Home' : tilde(os.folder)}</b>
        <label>
          <input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} /> Hidden
          files
        </label>
      </div>
      <div
        className="grid"
        onClick={(e) => {
          if (e.target === e.currentTarget) setPick('');
        }}
      >
        {items.map(([k, n]) => (
          <button
            key={k}
            className={(k === pick ? 'sel ' : '') + (os.fresh.has(n) ? 'fresh' : '')}
            onClick={(e) => {
              if (e.detail === 0 || os.small) open(k, n);
              else setPick(k);
            }}
            onDoubleClick={() => open(k, n)}
          >
            <FileIcon name={k} node={n} />
            <span>{k}</span>
          </button>
        ))}
        {!items.length && (
          <p>{ok ? 'This folder is empty.' : 'You do not have permission to look in here.'}</p>
        )}
      </div>
      <div className="status">
        <span>
          {sel
            ? `${mode(sel)}  ${sel.o}  ${sel.t === 'd' ? Object.keys(sel.c).length + ' items' : human(sel.big ?? size(sel.d)) + ((sel.big ?? size(sel.d)) < 1024 ? ' bytes' : '')}`
            : `${items.length} item${items.length === 1 ? '' : 's'}`}
        </span>
        <button title="Run this in the terminal" onClick={() => os.type(line)}>
          <Terminal size={16} weight="bold" />
          <code>{line}</code>
        </button>
      </div>
    </div>
  );
}
