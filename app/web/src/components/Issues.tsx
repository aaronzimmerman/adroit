import type { LedgerView } from 'adroit/shared';
import { labelOf, useLedger } from '../context.js';

/** One open issue: a node's dubious mark, or one of its open questions. */
interface Issue {
  place: string;
  kind: 'dubious' | 'question';
  text: string;
}

/** Every open issue, in document order: each root walked top-down, a node's dubious mark
 * before its questions. */
function issuesOf(view: LedgerView): Issue[] {
  const out: Issue[] = [];
  const walk = (place: string) => {
    const p = view.places[place];
    if (!p) return;
    const doc = p.node?.doc;
    if (doc?.dubious !== undefined) out.push({ place, kind: 'dubious', text: doc.dubious });
    for (const q of doc?.questions ?? []) out.push({ place, kind: 'question', text: q });
    for (const c of p.children) walk(c);
  };
  for (const r of view.roots) walk(r);
  return out;
}

/** The issues reading mode: the ledger's open issues in one list.
 * @DecisionRef ui:issues-in-one-list — every dubious mark and open question, in one list.
 * @DecisionRef ui:selecting-issue-travels — selecting an issue makes its node current in the
 * full ledger, which `onSelect` does. */
export function IssuesPanel({ onSelect }: { onSelect: (place: string) => void }) {
  const { view } = useLedger();
  const issues = issuesOf(view);
  return (
    <main className="issues-panel" aria-label="issues">
      <p className="muted">
        {issues.length === 0
          ? 'The ledger carries no open issues: nothing is dubious and no question stands.'
          : `${issues.length} open issue${issues.length === 1 ? '' : 's'} — each dubious mark and open question in the ledger.`}
      </p>
      <ul className="plain">
        {issues.map((it, i) => (
          <li key={i}>
            <button className="hit" onClick={() => onSelect(it.place)}>
              <div>
                <strong>{labelOf(view, it.place)}</strong> <span className="muted">{it.place}</span>
              </div>
              <div>
                <span className={`badge ${it.kind}`}>{it.kind === 'dubious' ? 'dubious' : 'question'}</span> {it.text}
              </div>
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
