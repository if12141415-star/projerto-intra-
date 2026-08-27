import { SocialProfileProvider } from './types';
import { StandardProfileResult } from '../../../src/types';
import { formatSafeAvatarUrl } from './utils';

export class TikTokProvider implements SocialProfileProvider {
  platform = 'tiktok' as const;

  canHandle(urlOrPlatform: string): boolean {
    const lower = urlOrPlatform.toLowerCase();
    return lower.includes('tiktok.com') || lower === 'tiktok';
  }

  extractUsername(profileUrl: string): { username: string; normalizedUrl: string } {
    const raw = profileUrl.trim();
    let username = '';

    const match = raw.match(/tiktok\.com\/@?([^/?#&]+)/i);
    if (match) {
      username = match[1].replace(/^@/, '').replace(/\/$/, '').trim();
    } else {
      username = raw.replace(/^@/, '').replace(/\/$/, '').trim();
    }

    if (['video', 'foryou', 'live', 'tag', 'music', 'discover'].includes(username.toLowerCase())) {
      username = '';
    }

    const normalizedUrl = username ? `https://www.tiktok.com/@${username}` : raw;
    return { username, normalizedUrl };
  }

  async getProfile(profileUrl: string): Promise<StandardProfileResult> {
    const { username, normalizedUrl } = this.extractUsername(profileUrl);
    const nowIso = new Date().toISOString();

    if (!username || username.length < 2) {
      return {
        platform: 'tiktok',
        profileUrl: normalizedUrl,
        username: username || 'desconhecido',
        displayName: 'Perfil Inválido',
        avatarUrl: null,
        followers: null,
        metricsUpdatedAt: nowIso,
        dataSource: 'TikTok',
        verified: false,
        status: 'ERROR',
        errorMessage: 'URL ou nome de usuário do TikTok inválido.',
      };
    }

    let displayName = username;
    let avatarUrl: string | null = null;
    let followers: number | null = null;
    let hasFoundRealMetadata = false;

    // 1. TikTok Official oEmbed API
    try {
      const oembedUrl = `https://www.tiktok.com/oembed?url=https://www.tiktok.com/@${encodeURIComponent(username)}`;
      const oembedRes = await fetch(oembedUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) SocialBattle/1.0' },
      });

      if (oembedRes.ok) {
        const oData = await oembedRes.json();
        if (oData && (oData.author_name || oData.thumbnail_url)) {
          if (oData.author_name) displayName = oData.author_name;
          if (oData.thumbnail_url) avatarUrl = formatSafeAvatarUrl(oData.thumbnail_url);
          hasFoundRealMetadata = true;
        }
      }
    } catch {
      // Continue
    }

    // 2. Fetch Public Profile for Real Follower Count and High-Resolution Avatar
    try {
      const publicUrl = `https://www.tiktok.com/@${encodeURIComponent(username)}`;
      const pageRes = await fetch(publicUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
          'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7',
        },
      });

      if (pageRes.status === 404) {
        return {
          platform: 'tiktok',
          profileUrl: normalizedUrl,
          username,
          displayName: username,
          avatarUrl: null,
          followers: null,
          metricsUpdatedAt: nowIso,
          dataSource: 'TikTok Oficial',
          verified: false,
          status: 'ERROR',
          errorMessage: '❌ Perfil não encontrado no TikTok.',
        };
      }

      const html = await pageRes.text();

      if (html.includes("Couldn't find this account") || html.includes('Não foi possível encontrar esta conta')) {
        return {
          platform: 'tiktok',
          profileUrl: normalizedUrl,
          username,
          displayName: username,
          avatarUrl: null,
          followers: null,
          metricsUpdatedAt: nowIso,
          dataSource: 'TikTok Oficial',
          verified: false,
          status: 'ERROR',
          errorMessage: '❌ Perfil não encontrado no TikTok.',
        };
      }

      // Check for JSON hydration script
      const universalMatch = html.match(/<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([^<]+)<\/script>/i);
      const sigiMatch = html.match(/<script id="SIGI_STATE"[^>]*>([^<]+)<\/script>/i);
      const jsonRaw = universalMatch?.[1] || sigiMatch?.[1];

      if (jsonRaw) {
        try {
          const parsed = JSON.parse(jsonRaw);
          const userDetail =
            parsed?.['__DEFAULT_SCOPE__']?.['webapp.user-detail']?.userInfo ||
            parsed?.UserModule?.users?.[username];
          const stats =
            parsed?.['__DEFAULT_SCOPE__']?.['webapp.user-detail']?.userInfo?.stats ||
            parsed?.UserModule?.stats?.[username];

          if (userDetail) {
            if (userDetail.user?.nickname) displayName = userDetail.user.nickname;
            if (userDetail.user?.avatarLarger && !avatarUrl) {
              avatarUrl = formatSafeAvatarUrl(userDetail.user.avatarLarger);
            }
            hasFoundRealMetadata = true;
          }

          if (stats && typeof stats.followerCount === 'number') {
            followers = stats.followerCount;
            hasFoundRealMetadata = true;
          }
        } catch {
          // ignore
        }
      }

      // Fallback regex for followerCount
      if (followers === null) {
        const followerRegex = /"followerCount"\s*:\s*(\d+)/i;
        const match = html.match(followerRegex);
        if (match) {
          const count = parseInt(match[1], 10);
          if (!isNaN(count)) {
            followers = count;
            hasFoundRealMetadata = true;
          }
        }
      }

      // Fallback regex for og:image
      if (!avatarUrl) {
        const ogImageMatch = html.match(/<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i);
        if (ogImageMatch) {
          avatarUrl = formatSafeAvatarUrl(ogImageMatch[1]);
          hasFoundRealMetadata = true;
        }
      }

      if (!displayName || displayName === username) {
        const ogTitleMatch = html.match(/<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i);
        if (ogTitleMatch) {
          const title = ogTitleMatch[1].split('(@')[0].split('|')[0].trim();
          if (title && title.length > 1 && !title.toLowerCase().includes('tiktok')) {
            displayName = title;
            hasFoundRealMetadata = true;
          }
        }
      }
    } catch {
      // ignore
    }

    if (hasFoundRealMetadata) {
      return {
        platform: 'tiktok',
        profileUrl: normalizedUrl,
        username,
        displayName: displayName || username,
        avatarUrl,
        followers,
        metricsUpdatedAt: nowIso,
        dataSource: 'TikTok (oEmbed & Perfil Oficial)',
        verified: true,
        status: 'VERIFIED',
      };
    }

    return {
      platform: 'tiktok',
      profileUrl: normalizedUrl,
      username,
      displayName: username,
      avatarUrl: null,
      followers: null,
      metricsUpdatedAt: nowIso,
      dataSource: 'TikTok',
      verified: false,
      status: 'DATA_UNAVAILABLE',
      errorMessage: 'Seguidores não disponíveis para consulta nesta plataforma.',
    };
  }

  async fetchProfile(queryOrUrl: string): Promise<StandardProfileResult> {
    return this.getProfile(queryOrUrl);
  }
}

export const TikTokProfileProvider = TikTokProvider;
