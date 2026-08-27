import type { Request, Response } from 'express';
import { dbService } from './lib/db';
import { checkRateLimit, getClientIp } from './lib/rateLimit';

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
    const ip = getClientIp(req);
    const rateCheck = checkRateLimit(`ranking:${ip}`, { windowMs: 60 * 1000, maxRequests: 60 });
    if (!rateCheck.allowed) {
      res.status(429).json({ error: rateCheck.error });
      return;
    }

    const type = (req.query.type as string) || 'sponsored';
    const platform = (req.query.platform as string) || 'all';

    if (type === 'most-followed') {
      const profiles = await dbService.getMostFollowedRanking(platform);
      res.json({
        disclaimer: 'RANKING POR SEGUIDORES — ordenado estritamente pela contagem de seguidores públicos obtidos de fontes oficiais.',
        type: 'most-followed',
        platform,
        totalProfiles: profiles.length,
        profiles,
        lastUpdated: new Date().toISOString(),
      });
      return;
    }

    // Default: Sponsored Ranking (💰 EM DESTAQUE)
    // Server-authoritative calculation: paidAmount DESC, confirmedAt ASC
    const ranking = await dbService.getSponsoredRanking(platform);
    res.json({
      disclaimer: 'POSIÇÕES PATROCINADAS — a posição é definida estritamente pelo valor financeiro confirmado. O número de seguidores NÃO define a posição patrocinada.',
      type: 'sponsored',
      platform,
      totalEntries: ranking.length,
      ranking,
      lastUpdated: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Error in /api/ranking:', error);
    res.status(500).json({ error: 'Erro ao carregar ranking.' });
  }
}
