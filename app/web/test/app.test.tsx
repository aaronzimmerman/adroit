import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { App, LedgerExplorer } from '../src/App.jsx';
import { LedgerRefusal, type LedgerClient } from '../src/client.js';
import { makeView } from './fixture.js';

afterEach(() => cleanup());

describe('the app', () => {
  // @DecisionRef ui:hosted-by-any-app — the explorer reaches a ledger only through the client its host gives it.
  // @DecisionRef ui:host-names-the-ledger — no control to open another ledger where the host fixes it.
  // @DecisionRef ui:shows-the-branch — the branch a change would land on is in sight.
  it('is hosted over any client, shows the branch, and offers no other ledger when the host names it', async () => {
    const view = makeView();
    const fetched = vi.fn();
    vi.stubGlobal('fetch', fetched);
    const refuse = async (): Promise<never> => {
      throw new LedgerRefusal('not in this test');
    };
    const client: LedgerClient = {
      ledger: async () => view,
      search: refuse,
      preview: refuse,
      change: refuse,
      lens: refuse,
      history: refuse,
      historyFiles: refuse,
      historyDiff: refuse,
    };
    const { container } = render(<LedgerExplorer client={client} brand="" />);
    const details = await screen.findByRole('complementary', { name: 'details' });
    expect(within(details).getByRole('heading', { name: 'Demo' })).toBeTruthy();
    expect(screen.getByText('on feature/login')).toBeTruthy();
    expect(screen.queryByTitle('open another ledger')).toBeNull();
    expect(screen.queryByText('adroit')).toBeNull();
    expect(container.firstElementChild!.className).toBe('adroit');
    expect(fetched).not.toHaveBeenCalled();
  });

  // @DecisionRef ui:organized-around-hierarchy — the navigation on the left, details on the right.
  it('opens on the first product tree, and selecting in the hierarchy drives the details panel', async () => {
    const view = makeView();
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(view), { status: 200 })));
    render(<App />);
    const details = await screen.findByRole('complementary', { name: 'details' });
    expect(within(details).getByRole('heading', { name: 'Demo' })).toBeTruthy();
    const nav = screen.getByRole('navigation', { name: 'hierarchy' });
    fireEvent.click(within(nav).getByRole('button', { name: 'Parent rule' }));
    await waitFor(() => expect(within(screen.getByRole('complementary', { name: 'details' })).getByText('Parents rule broadly.')).toBeTruthy());
    fireEvent.click(within(nav).getByRole('button', { name: /up a level/ }));
    await waitFor(() => expect(within(screen.getByRole('complementary', { name: 'details' })).getByRole('heading', { name: 'Demo' })).toBeTruthy());
  });

  // @DecisionRef ui:open-any-ledger — another ledger, opened by its directory.
  it('opens another ledger by its directory', async () => {
    const first = makeView();
    const second = { ...makeView(), corpus: 'second', dir: '/elsewhere/ledger' };
    const fetchMock = vi.fn(async (url: RequestInfo | URL) =>
      new Response(JSON.stringify(String(url) === '/api/open' ? second : first), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: '/tmp/fixture/ledger' }));
    fireEvent.change(screen.getByLabelText('ledger directory'), { target: { value: '/elsewhere/ledger' } });
    fireEvent.click(screen.getByRole('button', { name: 'open' }));
    await screen.findByText('second');
    expect(fetchMock).toHaveBeenCalledWith('/api/open', expect.objectContaining({ method: 'POST' }));
  });

  // @DecisionRef ui:issues-in-one-list — a reading mode beside the ledger and its history.
  // @DecisionRef ui:selecting-issue-travels — selecting returns to the ledger with the node current.
  it('the issues mode lists the open issues, and selecting one makes its node current in the full ledger', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(makeView()), { status: 200 })));
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Issues' }));
    const issues = screen.getByRole('main', { name: 'issues' });
    expect(within(issues).getByText('Does the demo need accounts?')).toBeTruthy();
    fireEvent.click(within(issues).getByRole('button', { name: /Online only/ }));
    await waitFor(() => expect(within(screen.getByRole('complementary', { name: 'details' })).getByText('This corner works online only.')).toBeTruthy());
  });

  it('the findings list travels to the place at fault', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(makeView()), { status: 200 })));
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'findings: 1' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: 'findings' })).getByRole('button', { name: /Parent rule/ }));
    await waitFor(() => expect(within(screen.getByRole('complementary', { name: 'details' })).getByText(/decision names 'app:x'/)).toBeTruthy());
  });
});
