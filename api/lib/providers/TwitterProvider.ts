import { SocialProfileProvider } from './types';
import { StandardProfileResult } from '../../../src/types';
import { formatSafeAvatarUrl } from './utils';

export class TwitterProvider implements SocialProfileProvider {
  platform = 'twitter' as const;

  canHandle(urlOrPlatform: string): boolean {
    const lower = urlOrPlatform.toLowerCase();
    return lower.includes('twitter.com') || lower.includes('x.com') || lower === 'twitter' || lower === 'x';
  }

  extractUsername(profileUrl: string): { username: string; normalizedUrl: string } {
    const raw = profileUrl.trim();
    let username = '';

    const match = raw.match(/(?:twitter|x)\.com\/([^/?#&]+)/i);
    if (match) {
      username = match[1].replace(/^@/, '').replace(/\/$/, '').trim();
    } else {
      username = raw.replace(/^@/, '').replace(/\/$/, '').trim();
    }

    if (['home', 'explore', 'notifications', 'messages', 'search'].includes(username.toLowerCase())) {
      username = '';
    }

    const normalizedUrl = username ? `https://x.com/${username}` : raw;
    return { username, normalizedUrl };
  }

  async getProfile(profileUrl: string): Promise<StandardProfileResult> {
    const { username, normalizedUrl } = this.extractUsername(profileUrl);
    const nowIso = new Date().toISOString();

    if (!username || username.length < 2) {
      return {
        platform: 'twitter',
        profileUrl: normalizedUrl,
        username: username || 'desconhecido',
        displayName: 'Perfil Inválido',
        avatarUrl: null,
        followers: null,
        metricsUpdatedAt: nowIso,
        dataSource: 'X / Twitter',
        verified: false,
        status: 'ERROR',
        errorMessage: 'URL ou username do X/Twitter inválido.',
      };
    }

    // Official Twitter Syndication Widget endpoint (publicly authorized by Twitter)
    try {
      const widgetUrl = `https://cdn.syndication.twimg.com/widgets/followbutton/info.json?screen_names=${encodeURIComponent(username)}`;
      const res = await fetch(widgetUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) SocialBattle/1.0' },
      });

      if (res.ok) {
        const data = await res.json();
        const info = Array.isArray(data) ? data[0] : data;
        if (info && (info.screen_name || info.name)) {
          let avatar = info.profile_image_url_https || null;
          if (avatar && avatar.includes('_normal.')) {
            avatar = avatar.replace('_normal.', '_400x400.');
          }

          return {
            platform: 'twitter',
            profileUrl: normalizedUrl,
            username: info.screen_name || username,
            displayName: info.name || info.screen_name || username,
            avatarUrl: formatSafeAvatarUrl(avatar),
            followers: typeof info.followers_count === 'number' ? info.followers_count : null,
            metricsUpdatedAt: nowIso,
            dataSource: 'X / Twitter Syndication (Oficial)',
            verified: true,
            status: 'VERIFIED',
          };
        }
      }
    } catch {
      // ignore
    }

    return {
      platform: 'twitter',
      profileUrl: normalizedUrl,
      username,
      displayName: username,
      avatarUrl: null,
      followers: null,
      metricsUpdatedAt: nowIso,
      dataSource: 'X / Twitter',
      verified: false,
      status: 'DATA_UNAVAILABLE',
      errorMessage: 'Seguidores não disponíveis para consulta nesta plataforma.',
    };
  }

  async fetchProfile(queryOrUrl: string): Promise<StandardProfileResult> {
    return this.getProfile(queryOrUrl);
  }
}

export const TwitterProfileProvider = TwitterProvider;
