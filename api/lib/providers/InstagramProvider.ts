import { SocialProfileProvider } from './types';
import { StandardProfileResult } from '../../../src/types';
import { parseFollowersCount, formatSafeAvatarUrl } from './utils';

export class InstagramProvider implements SocialProfileProvider {
  platform = 'instagram' as const;

  canHandle(urlOrPlatform: string): boolean {
    const lower = urlOrPlatform.toLowerCase();
    return lower.includes('instagram.com') || lower === 'instagram';
  }

  extractUsername(profileUrl: string): { username: string; normalizedUrl: string } {
    const raw = profileUrl.trim();
    let username = '';

    const match = raw.match(/instagram\.com\/([^/?#&]+)/i);
    if (match) {
      username = match[1].replace(/^@/, '').replace(/\/$/, '').trim();
    } else {
      username = raw.replace(/^@/, '').replace(/\/$/, '').trim();
    }

    if (['p', 'reel', 'reels', 'explore', 'stories', 'accounts', 'direct'].includes(username.toLowerCase())) {
      username = '';
    }

    const normalizedUrl = username ? `https://www.instagram.com/${username}/` : raw;
    return { username, normalizedUrl };
  }

  async getProfile(profileUrl: string): Promise<StandardProfileResult> {
    const { username, normalizedUrl } = this.extractUsername(profileUrl);
    const nowIso = new Date().toISOString();

    if (!username || username.length < 2) {
      return {
        platform: 'instagram',
        profileUrl: normalizedUrl,
        username: username || 'desconhecido',
        displayName: 'Perfil Inválido',
        avatarUrl: null,
        followers: null,
        metricsUpdatedAt: nowIso,
        dataSource: 'Instagram Graph API',
        verified: false,
        status: 'ERROR',
        errorMessage: 'URL ou nome de usuário do Instagram inválido.',
      };
    }

    // 1. Meta Graph API (if configured)
    const graphToken = process.env.INSTAGRAM_API_KEY || process.env.META_ACCESS_TOKEN;
    if (graphToken) {
      try {
        const graphRes = await fetch(
          `https://graph.instagram.com/v18.0/${encodeURIComponent(username)}?fields=id,username,name,profile_picture_url,followers_count&access_token=${encodeURIComponent(graphToken)}`,
          { headers: { 'User-Agent': 'SocialBattle/1.0' } }
        );
        if (graphRes.ok) {
          const gData = await graphRes.json();
          if (gData && (gData.username || gData.name)) {
            return {
              platform: 'instagram',
              profileUrl: normalizedUrl,
              username: gData.username || username,
              displayName: gData.name || gData.username || username,
              avatarUrl: formatSafeAvatarUrl(gData.profile_picture_url),
              followers: typeof gData.followers_count === 'number' ? gData.followers_count : null,
              metricsUpdatedAt: nowIso,
              dataSource: 'Instagram Graph API (Oficial)',
              verified: true,
              status: 'VERIFIED',
            };
          }
        }
      } catch {
        // Fallback to official public metadata
      }
    }

    // 2. Public OpenGraph & Schema.org Inspection
    try {
      const targetUrl = `https://www.instagram.com/${encodeURIComponent(username)}/`;
      const response = await fetch(targetUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
          'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7',
          'Cache-Control': 'no-cache',
        },
      });

      if (response.status === 404) {
        return {
          platform: 'instagram',
          profileUrl: normalizedUrl,
          username,
          displayName: username,
          avatarUrl: null,
          followers: null,
          metricsUpdatedAt: nowIso,
          dataSource: 'Instagram Oficial',
          verified: false,
          status: 'ERROR',
          errorMessage: '❌ Perfil não encontrado no Instagram.',
        };
      }

      const html = await response.text();

      if (html.includes("Sorry, this page isn't available") || html.includes('Esta página não está disponível')) {
        return {
          platform: 'instagram',
          profileUrl: normalizedUrl,
          username,
          displayName: username,
          avatarUrl: null,
          followers: null,
          metricsUpdatedAt: nowIso,
          dataSource: 'Instagram Oficial',
          verified: false,
          status: 'ERROR',
          errorMessage: '❌ Perfil não encontrado no Instagram.',
        };
      }

      let displayName = username;
      let avatarUrl: string | null = null;
      let followers: number | null = null;
      let hasFoundRealMetadata = false;

      // Parse OpenGraph Title
      const ogTitleMatch =
        html.match(/<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i) ||
        html.match(/<meta\s+content=["']([^"']+)["']\s+property=["']og:title["']/i);
      if (ogTitleMatch) {
        const fullTitle = ogTitleMatch[1];
        const namePart = fullTitle.split('(')[0].trim() || fullTitle.split('•')[0].trim();
        if (namePart && namePart.length > 1 && !namePart.toLowerCase().includes('instagram')) {
          displayName = namePart;
          hasFoundRealMetadata = true;
        }
      }

      // Parse OpenGraph Image (original avatar)
      const ogImageMatch =
        html.match(/<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i) ||
        html.match(/<meta\s+content=["']([^"']+)["']\s+property=["']og:image["']/i);
      if (ogImageMatch) {
        const rawImg = ogImageMatch[1].replace(/&amp;/g, '&');
        const formatted = formatSafeAvatarUrl(rawImg);
        if (formatted) {
          avatarUrl = formatted;
          hasFoundRealMetadata = true;
        }
      }

      // Parse OpenGraph Description for followers
      const ogDescMatch =
        html.match(/<meta\s+property=["']og:description["']\s+content=["']([^"']+)["']/i) ||
        html.match(/<meta\s+content=["']([^"']+)["']\s+property=["']og:description["']/i);
      if (ogDescMatch) {
        const desc = ogDescMatch[1];
        const followerMatch = desc.match(/([\d.,\s]+[kKmMbB]?)\s*(?:Followers|seguidores)/i);
        if (followerMatch) {
          const parsed = parseFollowersCount(followerMatch[1]);
          if (typeof parsed === 'number') {
            followers = parsed;
            hasFoundRealMetadata = true;
          }
        }
      }

      // Parse JSON-LD metadata
      const jsonLdMatch = html.match(/<script\s+type=["']application\/ld\+json["']>([^<]+)<\/script>/i);
      if (jsonLdMatch) {
        try {
          const jsonLd = JSON.parse(jsonLdMatch[1]);
          if (jsonLd.name && (!displayName || displayName === username)) {
            displayName = jsonLd.name;
            hasFoundRealMetadata = true;
          }
          if (jsonLd.image && !avatarUrl) {
            avatarUrl = formatSafeAvatarUrl(jsonLd.image);
            hasFoundRealMetadata = true;
          }
          if (jsonLd.interactionStatistic && !followers) {
            const count = jsonLd.interactionStatistic.userInteractionCount;
            if (typeof count === 'number' || typeof count === 'string') {
              const parsed = parseFollowersCount(String(count));
              if (parsed !== null) {
                followers = parsed;
                hasFoundRealMetadata = true;
              }
            }
          }
        } catch {
          // ignore
        }
      }

      if (hasFoundRealMetadata) {
        return {
          platform: 'instagram',
          profileUrl: normalizedUrl,
          username,
          displayName,
          avatarUrl,
          followers,
          metricsUpdatedAt: nowIso,
          dataSource: 'Instagram (Meta OpenGraph Oficial)',
          verified: true,
          status: 'VERIFIED',
        };
      }

      return {
        platform: 'instagram',
        profileUrl: normalizedUrl,
        username,
        displayName: username,
        avatarUrl: null,
        followers: null,
        metricsUpdatedAt: nowIso,
        dataSource: 'Instagram',
        verified: false,
        status: 'DATA_UNAVAILABLE',
        errorMessage: 'Seguidores não disponíveis para consulta nesta plataforma.',
      };
    } catch {
      return {
        platform: 'instagram',
        profileUrl: normalizedUrl,
        username,
        displayName: username,
        avatarUrl: null,
        followers: null,
        metricsUpdatedAt: nowIso,
        dataSource: 'Instagram',
        verified: false,
        status: 'ERROR',
        errorMessage: '⚠️ Não foi possível obter os dados públicos deste perfil.',
      };
    }
  }

  async fetchProfile(queryOrUrl: string): Promise<StandardProfileResult> {
    return this.getProfile(queryOrUrl);
  }
}

export const InstagramProfileProvider = InstagramProvider;
