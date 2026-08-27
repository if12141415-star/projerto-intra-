import express, { Request, Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';

// Import modular Serverless Function Handlers
import profileFetchHandler from './api/profile/fetch';
import profilesHandler from './api/profiles';
import rankingHandler from './api/ranking';
import challengeHandler from './api/challenge';
import authHandler from './api/auth';
import paymentsHandler from './api/payments';
import statsHandler from './api/stats';
import avatarProxyHandler from './api/proxy/avatar';

const app = express();
const PORT = 3000;

app.use(express.json());

// -------------------------------------------------------------
// SERVERLESS-COMPATIBLE API ROUTES
// -------------------------------------------------------------

// 0. Avatar CORS/Referrer safe image proxy
app.get('/api/proxy/avatar', (req: Request, res: Response) => {
  avatarProxyHandler(req, res);
});

// 1. Profile Fetch & Inspect
app.all('/api/profile/fetch', (req: Request, res: Response) => {
  profileFetchHandler(req, res);
});
app.all('/api/profiles/inspect', (req: Request, res: Response) => {
  profileFetchHandler(req, res);
});

// 2. Profiles Collection & Refresh
app.all('/api/profiles', (req: Request, res: Response) => {
  profilesHandler(req, res);
});
app.post('/api/profiles/:id/refresh-metrics', (req: Request, res: Response) => {
  req.query.action = 'refresh';
  req.query.id = req.params.id;
  profilesHandler(req, res);
});

// 3. Rankings (Server Authoritative)
app.all('/api/ranking', (req: Request, res: Response) => {
  rankingHandler(req, res);
});
app.get('/api/rankings/sponsored', (req: Request, res: Response) => {
  req.query.type = 'sponsored';
  rankingHandler(req, res);
});
app.get('/api/rankings/most-followed', (req: Request, res: Response) => {
  req.query.type = 'most-followed';
  rankingHandler(req, res);
});

// 4. Challenges / Social Battles 1v1
app.all('/api/challenge', (req: Request, res: Response) => {
  challengeHandler(req, res);
});
app.all('/api/challenges', (req: Request, res: Response) => {
  challengeHandler(req, res);
});
app.post('/api/challenges/create', (req: Request, res: Response) => {
  challengeHandler(req, res);
});
app.post('/api/challenges/:id/vote', (req: Request, res: Response) => {
  req.query.action = 'vote';
  req.query.id = req.params.id;
  challengeHandler(req, res);
});
app.post('/api/challenges/:id/comment', (req: Request, res: Response) => {
  req.query.action = 'comment';
  req.query.id = req.params.id;
  challengeHandler(req, res);
});

// 5. Auth & Session Signature
app.all('/api/auth', (req: Request, res: Response) => {
  authHandler(req, res);
});

// 6. Payments (Sponsored Highlight Orders & Confirmation)
app.all('/api/payments', (req: Request, res: Response) => {
  paymentsHandler(req, res);
});
app.post('/api/payments/create', (req: Request, res: Response) => {
  req.query.action = 'create';
  paymentsHandler(req, res);
});
app.post('/api/payments/confirm', (req: Request, res: Response) => {
  req.query.action = 'confirm';
  paymentsHandler(req, res);
});

// 7. Platform Global Stats
app.all('/api/stats', (req: Request, res: Response) => {
  statsHandler(req, res);
});

// Start Express Server + Vite Middleware Integration for Development & Production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🔥 Social Battle Serverless-Parity Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
