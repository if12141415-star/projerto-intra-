import type { Request, Response } from 'express';
import { dbService } from './lib/db';

export default async function handler(req: Request, res: Response): Promise<void> {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Método não permitido. Use GET.' });
    return;
  }

  try {
    const stats = await dbService.getPlatformStats();
    res.json(stats);
  } catch (error: any) {
    console.error('Error in /api/stats:', error);
    res.status(500).json({ error: 'Erro ao obter estatísticas.' });
  }
}
