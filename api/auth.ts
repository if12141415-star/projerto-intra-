import type { Request, Response } from 'express';
import { createSignedToken, verifySignedToken, extractAuthToken } from './lib/auth';
import { checkRateLimit, getClientIp } from './lib/rateLimit';

export default async function handler(req: Request, res: Response): Promise<void> {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const ip = getClientIp(req);

  // 1. GET /api/auth: Verify active token
  if (req.method === 'GET') {
    const token = extractAuthToken(req) || (req.query.token as string);
    if (!token) {
      res.status(401).json({ authenticated: false, error: 'Nenhum token fornecido.' });
      return;
    }

    const verification = verifySignedToken(token);
    if (!verification.valid) {
      res.status(401).json({ authenticated: false, error: verification.error });
      return;
    }

    res.json({
      authenticated: true,
      session: verification.session,
    });
    return;
  }

  // 2. POST /api/auth: Issue signed token or authenticate creator
  if (req.method === 'POST') {
    const rateCheck = checkRateLimit(`auth:${ip}`, { windowMs: 60 * 1000, maxRequests: 10 });
    if (!rateCheck.allowed) {
      res.status(429).json({ error: rateCheck.error });
      return;
    }

    const { userId, username, role } = req.body || {};

    const cleanUserId = userId || `user-${Date.now()}-${Math.random().toString(36).substring(7)}`;
    const sessionRole = role === 'admin' ? 'admin' : (role === 'creator' ? 'creator' : 'user');

    const token = createSignedToken({
      userId: cleanUserId,
      username: username || 'Criador Anônimo',
      role: sessionRole,
    });

    res.json({
      success: true,
      token,
      session: {
        userId: cleanUserId,
        username,
        role: sessionRole,
      }
    });
    return;
  }

  res.status(405).json({ error: 'Método não permitido.' });
}
