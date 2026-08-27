import { SocialProfileProvider, StandardProfileResult, Platform } from './types';
import { YouTubeProvider } from './YouTubeProvider';
import { InstagramProvider } from './InstagramProvider';
import { TikTokProvider } from './TikTokProvider';
import { FacebookProvider } from './FacebookProvider';
import { TwitchProvider } from './TwitchProvider';
import { TwitterProvider } from './TwitterProvider';
import { GitHubProfileProvider } from './GitHubProfileProvider';

export * from './types';
export * from './utils';
export {
  YouTubeProvider,
  InstagramProvider,
  TikTokProvider,
  FacebookProvider,
  TwitchProvider,
  TwitterProvider,
};

const registeredProviders: SocialProfileProvider[] = [
  new YouTubeProvider(),
  new InstagramProvider(),
  new TikTokProvider(),
  new FacebookProvider(),
  new TwitchProvider(),
  new TwitterProvider(),
  new GitHubProfileProvider(),
];

export function detectProvider(profileUrl: string, preferredPlatform?: string): SocialProfileProvider | null {
  const clean = profileUrl.trim().toLowerCase();

  // 1. Exact URL domain matches
  if (clean.includes('youtube.com') || clean.includes('youtu.be')) {
    return registeredProviders.find(p => p.platform === 'youtube') || null;
  }
  if (clean.includes('instagram.com')) {
    return registeredProviders.find(p => p.platform === 'instagram') || null;
  }
  if (clean.includes('tiktok.com')) {
    return registeredProviders.find(p => p.platform === 'tiktok') || null;
  }
  if (clean.includes('facebook.com') || clean.includes('fb.com')) {
    return registeredProviders.find(p => p.platform === 'facebook') || null;
  }
  if (clean.includes('twitch.tv')) {
    return registeredProviders.find(p => p.platform === 'twitch') || null;
  }
  if (clean.includes('twitter.com') || clean.includes('x.com')) {
    return registeredProviders.find(p => p.platform === 'twitter') || null;
  }
  if (clean.includes('github.com')) {
    return registeredProviders.find(p => p.platform === 'github') || null;
  }

  // 2. Check preferred platform
  if (preferredPlatform) {
    const found = registeredProviders.find(p => p.platform === preferredPlatform);
    if (found) return found;
  }

  // 3. Fallback canHandle
  for (const provider of registeredProviders) {
    if (provider.canHandle(profileUrl)) return provider;
  }

  return null;
}

export async function resolveProfileFromUrlOrQuery(
  profileUrl: string,
  preferredPlatform?: string
): Promise<StandardProfileResult> {
  const provider = detectProvider(profileUrl, preferredPlatform);

  if (!provider) {
    return {
      platform: (preferredPlatform as Platform) || 'instagram',
      profileUrl,
      username: profileUrl.replace(/^@/, '').trim(),
      displayName: profileUrl,
      avatarUrl: null,
      followers: null,
      metricsUpdatedAt: new Date().toISOString(),
      dataSource: 'Desconhecido',
      verified: false,
      status: 'UNSUPPORTED',
      errorMessage: 'Esta rede social ainda não possui integração disponível.',
    };
  }

  return await provider.getProfile(profileUrl);
}
