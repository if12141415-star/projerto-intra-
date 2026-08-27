import type { Request, Response } from 'express';
import { Platform, SocialProfile, StandardProfileResult } from '../../src/types';
import { resolveProfileFromUrlOrQuery } from '../lib/providers';
import { dbService } from '../lib/db';
import { checkRateLimit, getClientIp } from '../lib/rateLimit';

// Vercel Serverless Function Handler
export default async function handler(req: Request, res: Response): Promise<void> {
  // CORS & Security Headers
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
    // Rate Limiting: Max 30 fetches per minute per IP to protect upstream APIs
    const ip = getClientIp(req);
    const rateCheck = checkRateLimit(`profile-fetch:${ip}`, { windowMs: 60 * 1000, maxRequests: 30 });
    if (!rateCheck.allowed) {
      res.status(429).json({ error: rateCheck.error, status: 'ERROR' });
      return;
    }

    const query = (req.query.query as string) || '';
    const reqPlatform = (req.query.platform as Platform) || undefined;

    if (!query || query.trim().length === 0) {
      res.status(400).json({ error: 'Cole o link completo do seu perfil para buscar os dados.', status: 'ERROR' });
      return;
    }

    // 1. Check local cache / DB first to avoid querying external API repeatedly
    const existing = await dbService.findProfileByUrl(query);
    const now = Date.now();
    const oneHourMs = 60 * 60 * 1000;

    if (existing && existing.metrics?.fetchedAt) {
      const fetchedTime = new Date(existing.metrics.fetchedAt).getTime();
      // If cached recently (less than 1 hour), return cached real profile
      if (now - fetchedTime < oneHourMs) {
        res.json({
          found: true,
          status: 'VERIFIED',
          isExisting: true,
          profile: existing,
          providerResult: {
            platform: existing.platform,
            profileUrl: existing.profileUrl,
            username: existing.username,
            displayName: existing.creatorName,
            avatarUrl: existing.avatarUrl,
            followers: existing.metrics.followers,
            metricsUpdatedAt: existing.metrics.fetchedAt,
            dataSource: existing.metrics.dataSource || 'Banco de Dados (Cache Oficial)',
            verified: true,
            status: 'VERIFIED' as const,
          },
        });
        return;
      }
    }

    // 2. Resolve profile using specialized Provider architecture
    const providerResult: StandardProfileResult = await resolveProfileFromUrlOrQuery(query, reqPlatform);

    // Handle provider statuses strictly according to requirements
    if (providerResult.status === 'UNSUPPORTED') {
      res.status(400).json({
        found: false,
        status: 'UNSUPPORTED',
        error: 'Esta rede social ainda não possui integração disponível.',
        providerResult,
      });
      return;
    }

    if (providerResult.status === 'ERROR') {
      res.status(400).json({
        found: false,
        status: 'ERROR',
        error: providerResult.errorMessage || '❌ Perfil não encontrado',
        providerResult,
      });
      return;
    }

    if (providerResult.status === 'DATA_UNAVAILABLE') {
      res.status(200).json({
        found: true,
        status: 'DATA_UNAVAILABLE',
        error: 'Seguidores não disponíveis para consulta nesta plataforma.',
        providerResult,
      });
      return;
    }

    const nowIso = new Date().toISOString();

    const socialProfile: SocialProfile = {
      id: existing ? existing.id : `prof-${providerResult.platform}-${providerResult.username.toLowerCase().replace(/[^a-z0-9_-]/g, '')}`,
      userId: existing ? existing.userId : 'usr_public',
      creatorName: providerResult.displayName || providerResult.username,
      username: providerResult.username,
      platform: providerResult.platform,
      profileUrl: providerResult.profileUrl,
      avatarUrl: providerResult.avatarUrl,
      category: 'Criador de Conteúdo',
      isPlatformVerified: true,
      verificationStatus: 'verified_api',
      authorizedDeclaration: existing ? existing.authorizedDeclaration : false,
      createdAt: existing ? existing.createdAt : nowIso,
      verifiedAt: providerResult.metricsUpdatedAt || nowIso,
      dataSource: providerResult.dataSource,
      metrics: {
        profileId: existing ? existing.id : `prof-${providerResult.platform}-${providerResult.username.toLowerCase().replace(/[^a-z0-9_-]/g, '')}`,
        followers: providerResult.followers,
        fetchedAt: nowIso,
        verifiedAt: nowIso,
        dataSource: providerResult.dataSource,
        status: 'synced',
      },
    };

    res.json({
      found: true,
      status: 'VERIFIED',
      isExisting: Boolean(existing),
      profile: socialProfile,
      providerResult,
    });
  } catch (error: any) {
    const errorMsg = error?.message || '⚠️ Não foi possível obter os dados públicos deste perfil.';
    res.status(500).json({
      found: false,
      status: 'ERROR',
      error: errorMsg,
    });
  }
}
