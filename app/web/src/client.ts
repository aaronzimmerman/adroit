// The browser is a pure view: every fact arrives from whoever hosts the explorer and every write
// goes back through them (@DecisionRef eng:browser-is-pure-view). The host hands the explorer a
// client; the explorer never reaches a server by itself.
// @DecisionRef ui:hosted-by-any-app — the explorer's only way to a ledger is the client it is given.
import { createContext, useContext } from 'react';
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

/** Everything the explorer asks of its host. */
export interface LedgerClient {
  ledger(): Promise<LedgerView>;
  search(q: string): Promise<{ query: string; hits: SearchHit[] }>;
  preview(req: ChangeRequest): Promise<ChangePreview>;
  change(req: ChangeRequest): Promise<ChangeOutcome>;
  lens(id: string): Promise<{ id: string; citations: CodeCitation[] }>;
  history(skip?: number, head?: string): Promise<HistoryPage>;
  historyFiles(commit: string): Promise<HistoryFiles>;
  historyDiff(commit: string, path: string): Promise<HistoryDiff>;
  /** Open another ledger directory; a host that fixes the ledger leaves this out. */
  open?(dir: string): Promise<LedgerView>;
}

/**
 * A refusal stated in the user's terms: a client throws one to have its message shown as it is.
 * @DecisionRef eng:refusal-explains-itself — the host's stated reason reaches the user unchanged.
 */
export class LedgerRefusal extends Error {}

/** A refusal's message, or the generic line for anything else. */
export const reasonOf = (e: unknown, fallback: string): string => (e instanceof LedgerRefusal ? e.message : fallback);

/** The client for adroit's own server, whose routes live under `base`. */
export function fetchClient(base = ''): LedgerClient {
  async function call<T>(url: string, init?: RequestInit): Promise<T> {
    const res = await fetch(base + url, init);
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) throw new LedgerRefusal(typeof body.refusal === 'string' ? body.refusal : 'the request could not be completed');
    return body as T;
  }
  const post = <T>(url: string, body: unknown) =>
    call<T>(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return {
    ledger: () => call('/api/ledger'),
    open: (dir) => post('/api/open', { dir }),
    search: (q) => call(`/api/search?q=${encodeURIComponent(q)}`),
    preview: (req) => post('/api/change/preview', req),
    change: (req) => post('/api/change', req),
    lens: (id) => call(`/api/lens?id=${encodeURIComponent(id)}`),
    history: (skip = 0, head) => call(`/api/history?${new URLSearchParams({ skip: String(skip), ...(head ? { head } : {}) })}`),
    historyFiles: (commit) => call(`/api/history/files?${new URLSearchParams({ commit })}`),
    historyDiff: (commit, path) => call(`/api/history/diff?${new URLSearchParams({ commit, path })}`),
  };
}

export const ClientContext = createContext<LedgerClient | null>(null);

export function useClient(): LedgerClient {
  const client = useContext(ClientContext);
  if (!client) throw new Error('useClient outside a LedgerExplorer');
  return client;
}
