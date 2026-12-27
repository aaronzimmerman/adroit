// The thin local server: it owns every ledger read and write, the git operations and the code
// lens (@DecisionRef eng:thin-server-owns-files).
import * as fs from 'node:fs';
import * as path from 'node:path';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { Refusal } from './change.js';
import { ledgerService } from './service.js';

interface AppOptions {
  /** The ledger directory opened at start. */
  ledgerDir: string;
  webDist?: string;
}

/** adroit's own server: the service's functions as routes, and the standalone page. */
export function createApp(opts: AppOptions): Express {
  // @DecisionRef ui:open-any-ledger — the opened ledger is whichever directory the user points
  // the tool at, not only the one this repository holds.
  let ledgerDir = path.resolve(opts.ledgerDir);
  // A directory that does not exist yet still starts the server; the service says so when asked.
  const ledger = () => ledgerService(ledgerDir);
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  const wrap =
    (fn: (req: Request, res: Response) => Promise<void> | void) =>
    (req: Request, res: Response, next: NextFunction) => {
      Promise.resolve()
        .then(() => fn(req, res))
        .catch(next);
    };
  const text = (v: unknown) => String(v ?? '');

  app.get('/api/ledger', wrap(async (_req, res) => void res.json(await ledger().view())));

  app.post('/api/open', wrap(async (req, res) => {
    const asked = typeof req.body?.dir === 'string' ? req.body.dir.trim() : '';
    if (!asked) throw new Refusal('give the path of a ledger directory');
    const opened = ledgerService(asked.replace(/^~(?=$|\/)/, process.env.HOME ?? '~'));
    ledgerDir = opened.dir;
    res.json(await opened.view());
  }));

  app.get('/api/search', wrap(async (req, res) => void res.json(await ledger().search(text(req.query.q)))));
  app.get('/api/history', wrap(async (req, res) => {
    res.json(await ledger().history(Number(req.query.skip ?? 0), req.query.head === undefined ? undefined : String(req.query.head)));
  }));
  app.get('/api/history/files', wrap(async (req, res) => void res.json(await ledger().historyFiles(text(req.query.commit)))));
  app.get('/api/history/diff', wrap(async (req, res) => {
    res.json(await ledger().historyDiff(text(req.query.commit), text(req.query.path)));
  }));
  app.post('/api/change/preview', wrap(async (req, res) => void res.json(await ledger().preview(req.body))));
  app.post('/api/change', wrap(async (req, res) => void res.json(await ledger().change(req.body))));
  app.get('/api/lens', wrap(async (req, res) => void res.json(await ledger().lens(text(req.query.id)))));

  if (opts.webDist && fs.existsSync(opts.webDist)) {
    app.use(express.static(opts.webDist));
    app.get(/^\/(?!api\/).*/, (_req, res) => {
      res.sendFile(path.join(opts.webDist!, 'index.html'));
    });
  }

  // @DecisionRef eng:refusal-explains-itself — a user-caused refusal states what was wrong in
  // the user's terms; anything else stays a generic line with no internals.
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof Refusal) {
      res.status(422).json({ ok: false, refusal: err.message });
      return;
    }
    console.error(err);
    res.status(500).json({ ok: false, refusal: 'something went wrong on the server' });
  });

  return app;
}
