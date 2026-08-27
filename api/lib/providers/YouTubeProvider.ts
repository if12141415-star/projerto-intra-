import { SocialProfileProvider } from './types';
import { StandardProfileResult } from '../../../src/types';
import { parseFollowersCount, formatSafeAvatarUrl } from './utils';

export class YouTubeProvider implements SocialProfileProvider {
  platform = 'youtube' as const;

  canHandle(urlOrPlatform: string): boolean {
    const lower = urlOrPlatform.toLowerCase();
    return lower.includes('youtube.com') || lower.includes('youtu.be') || lower === 'youtube';
  }

  extractHandleOrId(profileUrl: string): { identifier: string; isHandle: boolean; normalizedUrl: string } {
    const raw = profileUrl.trim();
    let identifier = '';
    let isHandle = true;

    const channelMatch = raw.match(/youtube\.com\/channel\/([^/?#&]+)/i);
    const handleMatch = raw.match(/youtube\.com\/@([^/?#&]+)/i);
    const customMatch = raw.match(/youtube\.com\/c\/([^/?#&]+)/i);
    const userMatch = raw.match(/youtube\.com\/user\/([^/?#&]+)/i);

    if (channelMatch) {
      identifier = channelMatch[1];
      isHandle = false;
    } else if (handleMatch) {
      identifier = handleMatch[1].replace(/^@/, '');
      isHandle = true;
    } else if (customMatch) {
      identifier = customMatch[1];
      isHandle = false;
    } else if (userMatch) {
      identifier = userMatch[1];
      isHandle = false;
    } else {
      identifier = raw.replace(/^@/, '').replace(/\/$/, '').trim();
      isHandle = true;
    }

    const normalizedUrl = isHandle ? `https://www.youtube.com/@${identifier}` : `https://www.youtube.com/channel/${identifier}`;
    return { identifier, isHandle, normalizedUrl };
  }

  async getProfile(profileUrl: string): Promise<StandardProfileResult> {
    const { identifier, isHandle, normalizedUrl } = this.extractHandleOrId(profileUrl);
    const nowIso = new Date().toISOString();

    if (!identifier || identifier.length < 2) {
      return {
        platform: 'youtube',
        profileUrl: normalizedUrl,
        username: identifier || 'desconhecido',
        displayName: 'Canal Inválido',
        avatarUrl: null,
        followers: null,
        metricsUpdatedAt: nowIso,
        dataSource: 'YouTube Data API',
        verified: false,
        status: 'ERROR',
        errorMessage: 'URL ou identificador do canal do YouTube inválido.',
      };
    }

    // 1. YouTube Data API v3 (if key configured)
    const ytApiKey = process.env.YOUTUBE_API_KEY || process.env.GOOGLE_API_KEY;
    if (ytApiKey) {
      try {
        const param = isHandle ? `forHandle=@${encodeURIComponent(identifier)}` : `id=${encodeURIComponent(identifier)}`;
        const ytRes = await fetch(
          `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&${param}&key=${encodeURIComponent(ytApiKey)}`
        );
        if (ytRes.ok) {
          const ytData = await ytRes.json();
          const channel = ytData.items?.[0];
          if (channel) {
            const subs = channel.statistics?.subscriberCount;
            const parsedSubs = subs ? parseInt(subs, 10) : null;
            const thumb =
              channel.snippet?.thumbnails?.high?.url ||
              channel.snippet?.thumbnails?.medium?.url ||
              channel.snippet?.thumbnails?.default?.url;

            return {
              platform: 'youtube',
              profileUrl: normalizedUrl,
              username: channel.snippet?.customUrl?.replace(/^@/, '') || identifier,
              displayName: channel.snippet?.title || identifier,
              avatarUrl: formatSafeAvatarUrl(thumb),
              followers: isNaN(Number(parsedSubs)) ? null : parsedSubs,
              metricsUpdatedAt: nowIso,
              dataSource: 'YouTube Data API v3 (Oficial)',
              verified: true,
              status: 'VERIFIED',
            };
          }
        }
      } catch {
        // Fallback to official channel OpenGraph probing
      }
    }

    // 2. Fetch Public YouTube Channel Page & OpenGraph/InitialData
    try {
      const targetUrl = isHandle
        ? `https://www.youtube.com/@${encodeURIComponent(identifier)}`
        : `https://www.youtube.com/channel/${encodeURIComponent(identifier)}`;
      const pageRes = await fetch(targetUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
          'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7',
        },
      });

      if (pageRes.status === 404) {
        return {
          platform: 'youtube',
          profileUrl: normalizedUrl,
          username: identifier,
          displayName: identifier,
          avatarUrl: null,
          followers: null,
          metricsUpdatedAt: nowIso,
          dataSource: 'YouTube Oficial',
          verified: false,
          status: 'ERROR',
          errorMessage: '❌ Canal não encontrado no YouTube.',
        };
      }

      const html = await pageRes.text();

      if (html.includes('Este canal não existe') || html.includes('This channel does not exist')) {
        return {
          platform: 'youtube',
          profileUrl: normalizedUrl,
          username: identifier,
          displayName: identifier,
          avatarUrl: null,
          followers: null,
          metricsUpdatedAt: nowIso,
          dataSource: 'YouTube Oficial',
          verified: false,
          status: 'ERROR',
          errorMessage: '❌ Canal não encontrado no YouTube.',
        };
      }

      let displayName = identifier;
      let avatarUrl: string | null = null;
      let followers: number | null = null;
      let hasFoundRealData = false;

      // Extract OpenGraph Title
      const ogTitleMatch =
        html.match(/<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i) ||
        html.match(/<meta\s+name=["']title["']\s+content=["']([^"']+)["']/i);
      if (ogTitleMatch) {
        const title = ogTitleMatch[1].replace(/ - YouTube$/, '').trim();
        if (title && !title.toLowerCase().includes('youtube')) {
          displayName = title;
          hasFoundRealData = true;
        }
      }

      // Extract OpenGraph Image (original avatar)
      const ogImageMatch = html.match(/<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i);
      if (ogImageMatch) {
        const rawImg = ogImageMatch[1].replace(/&amp;/g, '&');
        avatarUrl = formatSafeAvatarUrl(rawImg);
        if (avatarUrl) hasFoundRealData = true;
      }

      // Extract subscriberCountText from embedded initial data
      const subLabelMatch = html.match(
        /"subscriberCountText"\s*:\s*\{\s*"accessibility"\s*:\s*\{\s*"accessibilityData"\s*:\s*\{\s*"label"\s*:\s*"([^"]+)"/i
      );
      const subSimpleMatch = html.match(/"subscriberCountText"\s*:\s*\{\s*"simpleText"\s*:\s*"([^"]+)"/i);

      const subString = subLabelMatch?.[1] || subSimpleMatch?.[1];
      if (subString) {
        const parsed = parseFollowersCount(subString);
        if (typeof parsed === 'number') {
          followers = parsed;
          hasFoundRealData = true;
        }
      }

      // Extract avatar thumbnail from channel header if og:image was missing
      const avatarMatch = html.match(/"avatar"\s*:\s*\{\s*"thumbnails"\s*:\s*\[\s*\{\s*"url"\s*:\s*"([^"]+)"/i);
      if (avatarMatch && !avatarUrl) {
        const candidate = formatSafeAvatarUrl(avatarMatch[1]);
        if (candidate) {
          avatarUrl = candidate;
          hasFoundRealData = true;
        }
      }

      if (hasFoundRealData) {
        return {
          platform: 'youtube',
          profileUrl: normalizedUrl,
          username: identifier,
          displayName: displayName || identifier,
          avatarUrl,
          followers,
          metricsUpdatedAt: nowIso,
          dataSource: 'YouTube (Canal Oficial)',
          verified: true,
          status: 'VERIFIED',
        };
      }

      return {
        platform: 'youtube',
        profileUrl: normalizedUrl,
        username: identifier,
        displayName: identifier,
        avatarUrl: null,
        followers: null,
        metricsUpdatedAt: nowIso,
        dataSource: 'YouTube',
        verified: false,
        status: 'DATA_UNAVAILABLE',
        errorMessage: 'Seguidores não disponíveis para consulta nesta plataforma.',
      };
    } catch {
      return {
        platform: 'youtube',
        profileUrl: normalizedUrl,
        username: identifier,
        displayName: identifier,
        avatarUrl: null,
        followers: null,
        metricsUpdatedAt: nowIso,
        dataSource: 'YouTube',
        verified: false,
        status: 'ERROR',
        errorMessage: '⚠️ Não foi possível obter os dados públicos deste perfil.',
      };
    }
  }

  // Backward compatibility alias
  async fetchProfile(queryOrUrl: string): Promise<StandardProfileResult> {
    return this.getProfile(queryOrUrl);
  }
}

export const YouTubeProfileProvider = YouTubeProvider;
