import { Platform, SearchProfileStatus, StandardProfileResult } from '../../../src/types';

export type { Platform, SearchProfileStatus, StandardProfileResult };

export type ProviderStatus = SearchProfileStatus;
export type ProviderResult = StandardProfileResult;

export interface SocialProfileProvider {
  platform: Platform;
  canHandle(urlOrPlatform: string): boolean;
  getProfile(profileUrl: string): Promise<StandardProfileResult>;
}

export type ProfileProvider = SocialProfileProvider;
