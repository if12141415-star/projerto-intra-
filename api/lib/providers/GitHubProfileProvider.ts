import { SocialProfileProvider, StandardProfileResult } from './types';
import { formatSafeAvatarUrl } from './utils';

export class GitHubProfileProvider implements SocialProfileProvider {
  platform = 'github' as const;

  canHandle(urlOrPlatform: string): boolean {
    const lower = urlOrPlatform.toLowerCase();
    return lower.includes('github.com') || lower === 'github';
  }

  extractUsername(profileUrl: string): { username: string; normalizedUrl: string } {
    const raw = profileUrl.trim();
    let username = '';

    const match = raw.match(/github\.com\/([^/?#&]+)/i);
    if (match) {
      username = match[1].replace(/^@/, '').replace(/\/$/, '').trim();
    } else {
      username = raw.replace(/^@/, '').replace(/\/$/, '').trim();
    }

    if (['about', 'pricing', 'features', 'enterprise', 'settings', 'orgs'].includes(username.toLowerCase())) {
      username = '';
    }

    const normalizedUrl = username ? `https://github.com/${username}` : raw;
    return { username, normalizedUrl };
  }

  async getProfile(profileUrl: string): Promise<StandardProfileResult> {
    const { username, normalizedUrl } = this.extractUsername(profileUrl);
    const nowIso = new Date().toISOString();

    if (!username || username.length < 2) {
      return {
        platform: 'github',
        profileUrl: normalizedUrl,
        username: username || 'desconhecido',
        displayName: 'Perfil Inválido',
        avatarUrl: null,
        followers: null,
        metricsUpdatedAt: nowIso,
        dataSource: 'GitHub Public REST API',
        verified: false,
        status: 'ERROR',
        errorMessage: 'URL ou nome de usuário do GitHub inválido.',
      };
    }

    try {
      const headers: Record<string, string> = {
        'User-Agent': 'SocialBattle-Vercel-App/1.0',
        'Accept': 'application/vnd.github.v3+json',
      };

      const ghToken = process.env.GITHUB_TOKEN;
      if (ghToken) {
        headers['Authorization'] = `token ${ghToken}`;
      }

      const res = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers });

      if (res.status === 404) {
        return {
          platform: 'github',
          profileUrl: normalizedUrl,
          username,
          displayName: username,
          avatarUrl: null,
          followers: null,
          metricsUpdatedAt: nowIso,
          dataSource: 'GitHub Public REST API',
          verified: false,
          status: 'ERROR',
          errorMessage: '❌ Perfil não encontrado no GitHub.',
        };
      }

      if (res.ok) {
        const data = await res.json();
        return {
          platform: 'github',
          profileUrl: normalizedUrl,
          username: data.login || username,
          displayName: data.name || data.login || username,
          avatarUrl: formatSafeAvatarUrl(data.avatar_url),
          followers: typeof data.followers === 'number' ? data.followers : null,
          metricsUpdatedAt: nowIso,
          dataSource: 'GitHub Public REST API (Oficial)',
          verified: true,
          status: 'VERIFIED',
        };
      }
    } catch {
      // ignore
    }

    return {
      platform: 'github',
      profileUrl: normalizedUrl,
      username,
      displayName: username,
      avatarUrl: null,
      followers: null,
      metricsUpdatedAt: nowIso,
      dataSource: 'GitHub Public REST API',
      verified: false,
      status: 'DATA_UNAVAILABLE',
      errorMessage: 'Seguidores não disponíveis para consulta nesta plataforma.',
    };
  }

  async fetchProfile(queryOrUrl: string): Promise<StandardProfileResult> {
    return this.getProfile(queryOrUrl);
  }
}
