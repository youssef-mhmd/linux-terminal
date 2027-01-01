import { ArrowClockwise, FloppyDisk, MagnifyingGlass } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { DOCS } from '@/lib/docs';
import { useOS } from '@/lib/os';
import { Rich } from './apps';
import Vim from './Vim';

export function ManualApp() {
  const os = useOS(), [q, setQ] = useState(''), s = q.trim().toLowerCase();
  const rank = (n: string) => n.startsWith(s) ? 0 : DOCS[n].d.toLowerCase().includes(s) ? 1 : 2;
  const hits = Object.keys(DOCS).filter(n => !s || `${n} ${DOCS[n].d} ${DOCS[n].use} ${DOCS[n].g}`.toLowerCase().includes(s)).sort((a, b) => s ? rank(a) - rank(b) : 0);
  const groups = s ? [['Results', hits] as const] : [...new Set(hits.map(n => DOCS[n].g))].map(g => [g, hits.filter(n => DOCS[n].g === g)] as const);
  return (
    <div className="manual"><label className="find"><MagnifyingGlass size={20} weight="bold" /><input value={q} onChange={e => setQ(e.target.value)} type="search" aria-label="Search commands" placeholder="What do you want to do? Try: delete, disk, count" /></label>
      <div className="scroll">{groups.map(([g, ns]) => <section key={g}><h3>{g}</h3>{ns.map(n => <article key={n}><b>{n}</b><div><p>{DOCS[n].d}</p><p><Rich t={DOCS[n].use} /></p></div><button title="Put this in the terminal" onClick={() => os.type(DOCS[n].ex)}>{DOCS[n].ex}</button></article>)}</section>)}{!hits.length && <p>No command matches that. Try a simpler word, such as copy or search.</p>}</div></div>
  );
}

export function MonitorApp() {
  const os = useOS(), ps = [...os.sh.procs].sort((a, b) => b.cpu - a.cpu), cpu = Math.min(100, Math.round(ps.reduce((t, p) => t + p.cpu, 0)));
  return (
    <div className="monitor"><div className={'load' + (cpu > 80 ? ' hot' : '')}><strong>{cpu}%</strong><span>CPU in use</span><div className="meter"><i style={{ width: cpu + '%' }} /></div></div>
      <div className="scroll"><table><thead><tr><th>Program</th><th>User</th><th>PID</th><th>CPU</th><th><span className="sr">Stop</span></th></tr></thead><tbody>{ps.map(p => <tr key={p.pid}><td>{p.c.split(' ').map((x, i) => i ? x : x.split('/').pop()).join(' ')}</td><td>{p.u}</td><td>{p.pid}</td><td>{p.cpu.toFixed(1)}%</td><td><button title={`Types kill ${p.pid} for you`} onClick={() => os.type(`${p.u === 'root' ? 'sudo ' : ''}kill ${p.pid}`)}>kill</button></td></tr>)}</tbody></table></div></div>
  );
}

export function EditorApp() { const os = useOS(); return os.vim ? <Vim key={os.file} path={os.file} /> : <Editor key={os.file} path={os.file} />; }
function Editor({ path }: { path: string }) {
  const os = useOS(), disk = os.sh.get(path)?.d ?? '', [text, setText] = useState(disk), [msg, setMsg] = useState('');
  const save = () => { const t = text && !text.endsWith('\n') ? text + '\n' : text; setText(t); setMsg(os.save(path, t) ?? 'Saved'); };
  return (
    <div className="editor"><div className="tools"><b>{path}</b><span role="status">{msg || (text !== disk ? 'Not saved yet' : '')}</span><button className="go" onClick={save}><FloppyDisk size={18} weight="bold" />Save</button></div>
      <textarea autoFocus aria-label={`Contents of ${path}`} spellCheck={false} value={text} onChange={e => { setText(e.target.value); setMsg(''); }} onKeyDown={e => { if ((e.ctrlKey || e.metaKey) && /^[so]$/i.test(e.key)) { e.preventDefault(); save(); } else if (e.ctrlKey && e.key === 'x' && e.currentTarget.selectionStart === e.currentTarget.selectionEnd) { e.preventDefault(); os.close('editor'); } }} /></div>
  );
}

export function BrowserApp() {
  const os = useOS(), [n, setN] = useState(0), html = os.sh.get(os.page)?.d ?? '', dir = os.page.replace(/[^/]*$/, '');
  const read = (p: string) => os.sh.get(dir + p)?.d ?? '';
  const css = read(/<link[^>]*href="([^"]+)"/.exec(html)?.[1] ?? '.'), js = read(/<script[^>]*src="([^"]+)"/.exec(html)?.[1] ?? '.');
  // Put the page's own stylesheet and script inside it, since the frame cannot read our pretend files.
  const doc = useMemo(() => html.replace(/<link[^>]*>/, () => `<style>${css}</style>`).replace(/<script[^>]*src=[^>]*><\/script>/, () => `<script>${js.replaceAll('</script', '<\\/script')}</script>`), [html, css, js]);
  return (
    <div className="browser"><div className="tools"><button aria-label="Reload" onClick={() => setN(n + 1)}><ArrowClockwise size={18} weight="bold" /></button><b>{os.page ? 'file://' + os.page : 'New tab'}</b></div>
      {os.page ? <iframe key={n} title="Web page" sandbox="allow-scripts" srcDoc={doc} /> : <div className="newtab"><p>There is no internet in here, but you can open pages stored on this computer.</p><button onClick={() => os.show('browser', '/home/user/projects/website/index.html')}>Open your website</button></div>}
      {os.frozen && <div className="frozen"><strong>Firefox is not responding</strong></div>}</div>
  );
}
