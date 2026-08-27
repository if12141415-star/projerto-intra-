export type Platform = 'instagram' | 'youtube' | 'tiktok' | 'facebook' | 'twitch' | 'twitter' | 'github' | 'linkedin';

export type VerificationStatus = 'verified_api' | 'manual_unverified' | 'partner_verified';

export type SearchProfileStatus =
  | 'SEARCHING'
  | 'FOUND'
  | 'VERIFIED'
  | 'DATA_UNAVAILABLE'
  | 'UNSUPPORTED'
  | 'ERROR';

export interface SocialProfileRecord {
  id: string;
  userId: string;
  platform: Platform;
  profileUrl: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  followers: number | null;
  dataSource: string;
  verified: boolean;
  lastUpdatedAt: string;
  createdAt: string;
}

export interface SocialMetricsHistoryRecord {
  id: string;
  profileId: string;
  followers: number | null;
  collectedAt: string;
  source: string;
}

export interface StandardProfileResult {
  platform: Platform;
  profileUrl: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  followers: number | null;
  metricsUpdatedAt: string;
  dataSource: string;
  verified: boolean;
  status: SearchProfileStatus;
  errorMessage?: string;
}

export interface SocialMetrics {
  profileId: string;
  followers: number | null;
  following?: number | null;
  postsOrVideos?: number | null;
  engagementRate?: number | null;
  viewsOrLikes?: number | null;
  fetchedAt: string; // ISO Date
  verifiedAt?: string; // ISO Date
  dataSource: string;
  status: 'synced' | 'failed' | 'cached';
  rawFollowersText?: string;
}

export interface SocialProfile {
  id: string;
  userId: string;
  creatorName: string;
  username: string;
  platform: Platform;
  profileUrl: string;
  avatarUrl: string | null;
  bio?: string;
  category?: string;
  isPlatformVerified?: boolean;
  verificationStatus: VerificationStatus;
  authorizedDeclaration: boolean;
  createdAt: string;
  verifiedAt?: string;
  dataSource?: string;
  metrics: SocialMetrics;
}

export interface RankingEntry {
  id: string;
  profileId: string;
  paidAmount: number; // in BRL / currency unit
  currency: string;
  status: 'active' | 'expired';
  position: number;
  confirmedAt: string;
  profile: SocialProfile;
  change24h?: number;
}

export interface PaymentOrder {
  id: string;
  profileId: string;
  userId: string;
  amount: number;
  currency: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  paymentMethod: 'pix' | 'credit_card';
  pixCode?: string;
  pixQrCodeUrl?: string;
  createdAt: string;
  confirmedAt?: string;
  profileSnapshot?: {
    username: string;
    platform: Platform;
    avatarUrl: string | null;
    creatorName: string;
  };
}

export interface BattleComment {
  id: string;
  author: string;
  side: 'A' | 'B';
  text: string;
  createdAt: string;
}

export interface ChallengeBattle {
  id: string;
  title: string;
  category: string;
  profileA: SocialProfile;
  profileB: SocialProfile;
  votesA: number;
  votesB: number;
  views: number;
  status: 'active' | 'concluded';
  comments: BattleComment[];
  createdAt: string;
  featured?: boolean;
}

export interface PlatformStats {
  totalSponsoredVolume: number;
  totalProfilesTracked: number;
  totalFollowersCombined: number;
  activeBattlesCount: number;
  lastUpdated: string;
}

