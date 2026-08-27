import { SocialProfileProvider } from './types';
import { StandardProfileResult } from '../../../src/types';
import { parseFollowersCount, formatSafeAvatarUrl } from './utils';

export class FacebookProvider implements SocialProfileProvider {
  platform = 'facebook' as const;

  canHandle(urlOrPlatform: string): boolean {
    const lower = urlOrPlatform.toLowerCase();
    return lower.includes('facebook.com') || lower.includes('fb.com') || lower === 'facebook';
  }

  extractIdentifier(profileUrl: string): { identifier: string; normalizedUrl: string } {
    const raw = profileUrl.trim();
    let identifier = '';

    const match = raw.match(/(?:facebook|fb)\.com\/([^/?#&]+)/i);
    if (match) {
      identifier = match[1].replace(/^@/, '').replace(/\/$/, '').trim();
    } else {
      identifier = raw.replace(/^@/, '').replace(/\/$/, '').trim();
    }

    if (['pages', 'watch', 'groups', 'gaming', 'marketplace', 'events'].includes(identifier.toLowerCase())) {
      identifier = '';
    }

    const normalizedUrl = identifier ? `https://www.facebook.com/${identifier}` : raw;
    return { identifier, normalizedUrl };
  }

  async getProfile(profileUrl: string): Promise<StandardProfileResult> {
    const { identifier, normalizedUrl } = this.extractIdentifier(profileUrl);
    const nowIso = new Date().toISOString();

    if (!identifier || identifier.length < 2) {
      return {
        platform: 'facebook',
        profileUrl: normalizedUrl,
        username: identifier || 'desconhecido',
        displayName: 'Perfil Inválido',
        avatarUrl: null,
        followers: null,
        metricsUpdatedAt: nowIso,
        dataSource: 'Facebook Graph API',
        verified: false,
        status: 'ERROR',
        errorMessage: 'URL ou identificador do Facebook inválido.',
      };
    }

    // 1. Meta Graph API for Facebook Pages / Profiles (if configured)
    const fbToken = process.env.FACEBOOK_API_KEY || process.env.META_ACCESS_TOKEN;
    if (fbToken) {
      try {
        const fbRes = await fetch(
          `https://graph.facebook.com/v18.0/${encodeURIComponent(identifier)}?fields=id,name,username,fan_count,followers_count,picture.width(500).height(500)&access_token=${encodeURIComponent(fbToken)}`
        );
        if (fbRes.ok) {
          const fbData = await fbRes.json();
          if (fbData && fbData.name) {
            const avatar = fbData.picture?.data?.url || null;
            const followers = fbData.followers_count ?? fbData.fan_count ?? null;
            return {
              platform: 'facebook',
              profileUrl: normalizedUrl,
              username: fbData.username || identifier,
              displayName: fbData.name || identifier,
              avatarUrl: formatSafeAvatarUrl(avatar),
              followers: typeof followers === 'number' ? followers : null,
              metricsUpdatedAt: nowIso,
              dataSource: 'Meta Facebook Graph API (Oficial)',
              verified: true,
              status: 'VERIFIED',
            };
          }
        }
      } catch {
        // Fallback
      }
    }

    // 2. Public OpenGraph inspection for Facebook Page/Profile
    try {
      const pageRes = await fetch(`https://www.facebook.com/${encodeURIComponent(identifier)}`, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8',
        },
      });

      if (pageRes.status === 404) {
        return {
          platform: 'facebook',
          profileUrl: normalizedUrl,
          username: identifier,
          displayName: identifier,
          avatarUrl: null,
          followers: null,
          metricsUpdatedAt: nowIso,
          dataSource: 'Facebook Oficial',
          verified: false,
          status: 'ERROR',
          errorMessage: '❌ Perfil/Página não encontrada no Facebook.',
        };
      }

      const html = await pageRes.text();
      let displayName = identifier;
      let avatarUrl: string | null = null;
      let followers: number | null = null;
      let hasFound = false;

      const ogTitle = html.match(/<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i);
      if (ogTitle) {
        const title = ogTitle[1].replace(/ \| Facebook$/, '').replace(/ - Home \| Facebook$/, '').trim();
        if (title && !title.toLowerCase().includes('facebook')) {
          displayName = title;
          hasFound = true;
        }
      }

      const ogImg = html.match(/<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i);
      if (ogImg) {
        const formatted = formatSafeAvatarUrl(ogImg[1].replace(/&amp;/g, '&'));
        if (formatted) {
          avatarUrl = formatted;
          hasFound = true;
        }
      }

      const ogDesc = html.match(/<meta\s+property=["']og:description["']\s+content=["']([^"']+)["']/i);
      if (ogDesc) {
        const desc = ogDesc[1];
        const match = desc.match(/([\d.,\s]+[kKmMbB]?)\s*(?:curtidas|seguidores|likes|followers)/i);
        if (match) {
          const parsed = parseFollowersCount(match[1]);
          if (parsed !== null) {
            followers = parsed;
            hasFound = true;
          }
        }
      }

      if (hasFound) {
        return {
          platform: 'facebook',
          profileUrl: normalizedUrl,
          username: identifier,
          displayName,
          avatarUrl,
          followers,
          metricsUpdatedAt: nowIso,
          dataSource: 'Facebook (Meta OpenGraph Oficial)',
          verified: true,
          status: 'VERIFIED',
        };
      }
    } catch {
      // ignore
    }

    return {
      platform: 'facebook',
      profileUrl: normalizedUrl,
      username: identifier,
      displayName: identifier,
      avatarUrl: null,
      followers: null,
      metricsUpdatedAt: nowIso,
      dataSource: 'Facebook',
      verified: false,
      status: 'DATA_UNAVAILABLE',
      errorMessage: 'Seguidores não disponíveis para consulta nesta plataforma.',
    };
  }

  async fetchProfile(queryOrUrl: string): Promise<StandardProfileResult> {
    return this.getProfile(queryOrUrl);
  }
}

export const FacebookProfileProvider = FacebookProvider;
