import type { Request, Response } from 'express';
import { dbService } from './lib/db';
import { antiCheat } from './lib/antiCheat';
import { checkRateLimit, getClientIp } from './lib/rateLimit';
import { fetchOfficialProfileMetrics } from './lib/socialIntegrations';

export default async function handler(req: Request, res: Response): Promise<void> {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const ip = getClientIp(req);

  // 1. GET: List all verified profiles
  if (req.method === 'GET') {
    try {
      const platform = (req.query.platform as string) || undefined;
      let profiles = await dbService.getAllProfiles();

      if (platform && platform !== 'all') {
        profiles = profiles.filter(p => p.platform === platform);
      }

      res.json({
        total: profiles.length,
        profiles,
      });
    } catch (error: any) {
      res.status(500).json({ error: 'Erro ao listar perfis.' });
    }
    return;
  }

  // 2. POST: Register new profile or refresh metrics
  if (req.method === 'POST') {
    try {
      const action = req.query.action as string;

      // Sub-action: Refresh official metrics
      if (action === 'refresh') {
        const id = req.query.id as string || req.body?.id;
        if (!id) {
          res.status(400).json({ error: 'ID do perfil não informado.' });
          return;
        }

        const profile = await dbService.getProfileById(id);
        if (!profile) {
          res.status(404).json({ error: 'Perfil não encontrado.' });
          return;
        }

        // Re-fetch official stats
        const updated = await fetchOfficialProfileMetrics(profile.platform, profile.username);
        const saved = await dbService.updateProfileMetrics(profile.id, updated.metrics);

        res.json({
          success: true,
          message: 'Métricas atualizadas com sucesso.',
          metrics: saved?.metrics,
        });
        return;
      }

      // Normal Registration with Anti-Cheat & Rate Limit
      const rateCheck = checkRateLimit(`profile-register:${ip}`, { windowMs: 60 * 1000, maxRequests: 10 });
      if (!rateCheck.allowed) {
        res.status(429).json({ error: rateCheck.error });
        return;
      }

      const { profile, authorizedDeclaration } = req.body || {};

      if (!profile || !profile.username || !profile.platform) {
        res.status(400).json({ error: 'Dados do perfil incompletos.' });
        return;
      }

      if (!authorizedDeclaration) {
        res.status(400).json({
          error: 'É obrigatório declarar a titularidade ou autorização expressa para cadastrar o perfil.'
        });
        return;
      }

      // ANTI-CHEAT SANITIZATION: Client cannot spoof follower counts or metrics
      const verifiedProfile = await antiCheat.sanitizeAndVerifyProfile(profile, authorizedDeclaration);
      const savedProfile = await dbService.saveProfile(verifiedProfile);

      res.json({
        profile: savedProfile,
        message: 'Perfil verificado e registrado com sucesso.',
      });
    } catch (error: any) {
      console.error('Error registering profile:', error);
      res.status(500).json({ error: error.message || 'Falha ao salvar perfil.' });
    }
    return;
  }

  res.status(405).json({ error: 'Método não permitido.' });
}
