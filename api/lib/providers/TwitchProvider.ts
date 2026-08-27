import { SocialProfileProvider } from './types';
import { StandardProfileResult } from '../../../src/types';
import { formatSafeAvatarUrl } from './utils';

export class TwitchProvider implements SocialProfileProvider {
  platform = 'twitch' as const;

  canHandle(urlOrPlatform: string): boolean {
    const lower = urlOrPlatform.toLowerCase();
    return lower.includes('twitch.tv') || lower === 'twitch';
  }

  extractUsername(profileUrl: string): { username: string; normalizedUrl: string } {
    const raw = profileUrl.trim();
    let username = '';

    const match = raw.match(/twitch\.tv\/([^/?#&]+)/i);
    if (match) {
      username = match[1].replace(/^@/, '').replace(/\/$/, '').trim();
    } else {
      username = raw.replace(/^@/, '').replace(/\/$/, '').trim();
    }

    const normalizedUrl = username ? `https://www.twitch.tv/${username}` : raw;
    return { username, normalizedUrl };
  }

  async getProfile(profileUrl: string): Promise<StandardProfileResult> {
    const { username, normalizedUrl } = this.extractUsername(profileUrl);
    const nowIso = new Date().toISOString();

    if (!username || username.length < 2) {
      return {
        platform: 'twitch',
        profileUrl: normalizedUrl,
        username: username || 'desconhecido',
        displayName: 'Canal Inválido',
        avatarUrl: null,
        followers: null,
        metricsUpdatedAt: nowIso,
        dataSource: 'Twitch',
        verified: false,
        status: 'ERROR',
        errorMessage: 'URL ou nome de usuário da Twitch inválido.',
      };
    }

    // 1. Twitch Helix API (if Client ID & Client Secret or Token configured)
    const twitchClientId = process.env.TWITCH_CLIENT_ID;
    const twitchSecret = process.env.TWITCH_CLIENT_SECRET;

    if (twitchClientId && twitchSecret) {
      try {
        // Obtain App Access Token
        const tokenRes = await fetch(
          `https://id.twitch.tv/oauth2/token?client_id=${encodeURIComponent(twitchClientId)}&client_secret=${encodeURIComponent(twitchSecret)}&grant_type=client_credentials`,
          { method: 'POST' }
        );
        if (tokenRes.ok) {
          const tokenData = await tokenRes.json();
          const accessToken = tokenData.access_token;

          // Fetch user details
          const userRes = await fetch(`https://api.twitch.tv/helix/users?login=${encodeURIComponent(username)}`, {
            headers: {
              'Client-Id': twitchClientId,
              'Authorization': `Bearer ${accessToken}`,
            },
          });

          if (userRes.ok) {
            const userData = await userRes.json();
            const u = userData.data?.[0];
            if (u) {
              // Fetch followers count from channels/followers endpoint
              let followers: number | null = null;
              try {
                const folRes = await fetch(`https://api.twitch.tv/helix/channels/followers?broadcaster_id=${u.id}`, {
                  headers: {
                    'Client-Id': twitchClientId,
                    'Authorization': `Bearer ${accessToken}`,
                  },
                });
                if (folRes.ok) {
                  const folData = await folRes.json();
                  if (typeof folData.total === 'number') {
                    followers = folData.total;
                  }
                }
              } catch {
                // followers optional
              }

              return {
                platform: 'twitch',
                profileUrl: normalizedUrl,
                username: u.login || username,
                displayName: u.display_name || u.login || username,
                avatarUrl: formatSafeAvatarUrl(u.profile_image_url),
                followers,
                metricsUpdatedAt: nowIso,
                dataSource: 'Twitch Helix API (Oficial)',
                verified: true,
                status: 'VERIFIED',
              };
            }
          }
        }
      } catch {
        // Fallback
      }
    }

    // 2. Twitch OpenGraph Probe
    try {
      const pageRes = await fetch(`https://www.twitch.tv/${encodeURIComponent(username)}`, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
      });

      if (pageRes.status === 404) {
        return {
          platform: 'twitch',
          profileUrl: normalizedUrl,
          username,
          displayName: username,
          avatarUrl: null,
          followers: null,
          metricsUpdatedAt: nowIso,
          dataSource: 'Twitch Oficial',
          verified: false,
          status: 'ERROR',
          errorMessage: '❌ Canal não encontrado na Twitch.',
        };
      }

      const html = await pageRes.text();
      let displayName = username;
      let avatarUrl: string | null = null;
      let hasReal = false;

      const ogTitle = html.match(/<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i);
      if (ogTitle) {
        const title = ogTitle[1].replace(/ - Twitch$/, '').trim();
        if (title && !title.toLowerCase().includes('twitch')) {
          displayName = title;
          hasReal = true;
        }
      }

      const ogImg = html.match(/<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i);
      if (ogImg) {
        avatarUrl = formatSafeAvatarUrl(ogImg[1]);
        if (avatarUrl) hasReal = true;
      }

      if (hasReal) {
        return {
          platform: 'twitch',
          profileUrl: normalizedUrl,
          username,
          displayName,
          avatarUrl,
          followers: null,
          metricsUpdatedAt: nowIso,
          dataSource: 'Twitch (OpenGraph Oficial)',
          verified: true,
          status: 'VERIFIED',
        };
      }
    } catch {
      // ignore
    }

    return {
      platform: 'twitch',
      profileUrl: normalizedUrl,
      username,
      displayName: username,
      avatarUrl: null,
      followers: null,
      metricsUpdatedAt: nowIso,
      dataSource: 'Twitch',
      verified: false,
      status: 'DATA_UNAVAILABLE',
      errorMessage: 'Seguidores não disponíveis para consulta nesta plataforma.',
    };
  }

  async fetchProfile(queryOrUrl: string): Promise<StandardProfileResult> {
    return this.getProfile(queryOrUrl);
  }
}

export const TwitchProfileProvider = TwitchProvider;
