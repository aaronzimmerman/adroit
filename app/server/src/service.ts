// Everything a host does with one ledger directory, with no HTTP in it: adroit's own server maps
// its routes onto this, and another app maps its own protocol onto the same functions.
// @DecisionRef ui:hosted-by-any-app — one service per ledger directory, the same for every host.
// @DecisionRef eng:thin-server-owns-files — every ledger read and write, the git operations and
// the code lens happen here, on the host's server.
import * as fs from 'node:fs';
import * as path from 'node:path';
import type {
  ChangeOutcome,
  ChangePreview,
  ChangeRequest,
  CodeCitation,
  HistoryDiff,
  HistoryFiles,
  HistoryPage,
  LedgerView,
  SearchHit,
} from 'adroit/shared';
import { applyChange, previewChange, Refusal } from './change.js';
import { GitFacts, repoOf } from './gitfacts.js';
import { LedgerHistory } from './history.js';
import { openLedger } from './ledger.js';
import { citationsFor } from './lens.js';
import { searchLedger } from './search.js';
import { buildView } from './snapshot.js';

export interface LedgerService {
  /** The ledger directory, absolute. */
  readonly dir: string;
  view(): Promise<LedgerView>;
  search(q: string): Promise<{ query: string; hits: SearchHit[] }>;
  /** @DecisionRef ui:change-shows-implications — measured before anything is written. */
  preview(req: ChangeRequest): Promise<ChangePreview>;
  change(req: ChangeRequest): Promise<ChangeOutcome>;
  lens(id: string): Promise<{ id: string; citations: CodeCitation[] }>;
  history(skip?: number, head?: string): Promise<HistoryPage>;
  historyFiles(commit: string): Promise<HistoryFiles>;
  historyDiff(commit: string, file: string): Promise<HistoryDiff>;
}

/** The service over one ledger directory; refuses a path that is not a directory. */
export function ledgerService(ledgerDir: string): LedgerService {
  const dir = path.resolve(ledgerDir);
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) throw new Refusal(`${dir} is not a directory`);
  const view = async () => {
    const repo = await repoOf(dir);
    return buildView(openLedger(dir), repo ? new GitFacts(repo) : null);
  };
  const history = async () => {
    const repo = await repoOf(dir);
    if (!repo) throw new Refusal('this ledger is not inside a git repository, so it has no commit history');
    return new LedgerHistory(new GitFacts(repo), dir);
  };
  return {
    dir,
    view,
    search: async (q) => ({ query: q, hits: searchLedger(await view(), q) }),
    preview: async (req) => previewChange(dir, req),
    change: async (req) => applyChange(dir, await repoOf(dir), req),
    lens: async (id) => {
      const repo = await repoOf(dir);
      if (!repo) throw new Refusal('this ledger is not inside a git repository, so there is no code to read');
      const rec = openLedger(dir).store.byId.get(id);
      return { id, citations: await citationsFor(new GitFacts(repo), dir, id, rec?._node ?? null) };
    },
    history: async (skip = 0, head) => (await history()).page(skip, head),
    historyFiles: async (commit) => (await history()).files(commit),
    historyDiff: async (commit, file) => (await history()).diff(commit, file),
  };
}
