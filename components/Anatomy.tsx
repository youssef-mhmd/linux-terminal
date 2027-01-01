import { useSyncExternalStore } from 'react';
import { DOCS } from '@/lib/docs';
import { useOS } from '@/lib/os';
import { explain } from '@/lib/shell';
import { Rich } from './apps';

// A command taken apart: every piece with its meaning underneath.
export default function Anatomy() {
  const os = useOS();
  const line = useSyncExternalStore(os.subscribeGuide, os.guideLine);
  if (!line) return <p>Start typing to see each part of your command explained.</p>;
  const parts = explain(line, os.sh.alias);
  const names = parts.flatMap((p) => (p.name ? [p.name] : []));
  const command = names.find((name) => name !== 'sudo') ?? names[0];
  return (
    <>
      <div className="anatomy">
        {parts.map((part, i) => (
          <div key={i} className={'bit ' + part.kind}>
            <b>{part.raw}</b>
            <span>
              <Rich t={part.text} />
            </span>
          </div>
        ))}
      </div>
      {command && DOCS[command] && (
        <p>
          <strong>Best for</strong> <Rich t={DOCS[command].use} />
        </p>
      )}
    </>
  );
}
