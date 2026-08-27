import type { Request, Response } from 'express';
import { dbService } from './lib/db';
import { checkRateLimit, getClientIp } from './lib/rateLimit';
import { BattleComment, ChallengeBattle } from '../src/types';

export default async function handler(req: Request, res: Response): Promise<void> {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const ip = getClientIp(req);

  // 1. GET /api/challenge - List battles
  if (req.method === 'GET') {
    try {
      const battles = await dbService.getChallenges();
      res.json({ battles });
    } catch (error: any) {
      res.status(500).json({ error: 'Erro ao buscar batalhas.' });
    }
    return;
  }

  // 2. POST /api/challenge - Create, Vote, Comment
  if (req.method === 'POST') {
    try {
      const action = req.query.action as string;

      // ACTION: VOTE
      if (action === 'vote') {
        const id = (req.query.id as string) || req.body?.battleId;
        const side = req.body?.side as 'A' | 'B';

        if (!id || !side || (side !== 'A' && side !== 'B')) {
          res.status(400).json({ error: 'ID do duelo e lado (A ou B) são obrigatórios.' });
          return;
        }

        // Anti-spam rate limiting: max 12 votes per minute per IP
        const rateCheck = checkRateLimit(`vote:${ip}:${id}`, { windowMs: 60 * 1000, maxRequests: 12 });
        if (!rateCheck.allowed) {
          res.status(429).json({ error: 'Limite de votos atingido para este duelo. Aguarde um momento.' });
          return;
        }

        const voteResult = await dbService.voteChallenge(id, side);
        if (!voteResult) {
          res.status(404).json({ error: 'Desafio não encontrado.' });
          return;
        }

        res.json({
          success: true,
          ...voteResult,
        });
        return;
      }

      // ACTION: COMMENT
      if (action === 'comment') {
        const id = (req.query.id as string) || req.body?.battleId;
        const { author, text, side } = req.body || {};

        if (!id || !text || text.trim().length === 0) {
          res.status(400).json({ error: 'Texto do comentário é obrigatório.' });
          return;
        }

        // Anti-spam rate limiting: max 5 comments per minute per IP
        const rateCheck = checkRateLimit(`comment:${ip}`, { windowMs: 60 * 1000, maxRequests: 5 });
        if (!rateCheck.allowed) {
          res.status(429).json({ error: 'Muitos comentários enviados recentemente. Aguarde.' });
          return;
        }

        const comment: BattleComment = {
          id: `c-${Date.now()}-${Math.random().toString(36).substring(7)}`,
          author: typeof author === 'string' && author.trim() ? author.trim().slice(0, 40) : 'Fã Anônimo',
          side: side === 'B' ? 'B' : 'A',
          text: text.trim().slice(0, 240),
          createdAt: new Date().toISOString(),
        };

        const result = await dbService.addChallengeComment(id, comment);
        if (!result) {
          res.status(404).json({ error: 'Desafio não encontrado.' });
          return;
        }

        res.json({
          success: true,
          comment: result.comment,
          comments: result.comments,
        });
        return;
      }

      // ACTION: CREATE 1v1 BATTLE
      const rateCheck = checkRateLimit(`battle-create:${ip}`, { windowMs: 60 * 1000, maxRequests: 5 });
      if (!rateCheck.allowed) {
        res.status(429).json({ error: rateCheck.error });
        return;
      }

      const { title, profileAId, profileBId, category } = req.body || {};

      if (!profileAId || !profileBId || profileAId === profileBId) {
        res.status(400).json({ error: 'Selecione dois perfis distintos para o duelo.' });
        return;
      }

      const pA = await dbService.getProfileById(profileAId);
      const pB = await dbService.getProfileById(profileBId);

      if (!pA || !pB) {
        res.status(404).json({ error: 'Um ou ambos os perfis não foram encontrados.' });
        return;
      }

      const newBattle: ChallengeBattle = {
        id: `battle-${Date.now()}`,
        title: title?.trim() || `${pA.creatorName} ⚔️ ${pB.creatorName}`,
        category: category?.trim() || 'Duelo da Comunidade',
        profileA: pA,
        profileB: pB,
        votesA: 0,
        votesB: 0,
        views: 1,
        status: 'active',
        comments: [],
        createdAt: new Date().toISOString(),
        featured: false,
      };

      const saved = await dbService.createChallenge(newBattle);
      res.json({
        battle: saved,
        message: 'Novo Desafio Social criado com sucesso!',
      });
    } catch (error: any) {
      console.error('Error in /api/challenge:', error);
      res.status(500).json({ error: error.message || 'Erro ao processar desafio.' });
    }
    return;
  }

  res.status(405).json({ error: 'Método não permitido.' });
}
