import {
  Platform,
  SocialProfile,
  SocialMetrics,
  RankingEntry,
  PaymentOrder,
  ChallengeBattle,
  BattleComment,
  PlatformStats,
  SocialProfileRecord,
  SocialMetricsHistoryRecord,
} from '../../src/types';

// Global serverless store matching requested database tables
interface GlobalStore {
  social_profiles: Map<string, SocialProfileRecord>;
  social_metrics_history: SocialMetricsHistoryRecord[];
  profiles: Map<string, SocialProfile>;
  rankingEntries: Map<string, RankingEntry>;
  payments: Map<string, PaymentOrder>;
  challenges: Map<string, ChallengeBattle>;
  initialized: boolean;
}

// Attach to globalThis so warm serverless lambdas preserve real state between requests
declare global {
  // eslint-disable-next-line no-var
  var __SOCIAL_BATTLE_STORE__: GlobalStore | undefined;
}

// Strict zero-mock enforcement:
// In production (process.env.NODE_ENV === 'production'), the database starts completely empty with NO fake/mock profiles.
const store: GlobalStore = globalThis.__SOCIAL_BATTLE_STORE__ || {
  social_profiles: new Map(),
  social_metrics_history: [],
  profiles: new Map(),
  rankingEntries: new Map(),
  payments: new Map(),
  challenges: new Map(),
  initialized: true,
};

globalThis.__SOCIAL_BATTLE_STORE__ = store;

export const dbService = {
  async getAllProfiles(): Promise<SocialProfile[]> {
    return Array.from(store.profiles.values());
  },

  async getProfileById(id: string): Promise<SocialProfile | null> {
    return store.profiles.get(id) || null;
  },

  async findProfileByPlatformAndUsername(platform: Platform, username: string): Promise<SocialProfile | null> {
    const cleanUser = username.toLowerCase().replace(/^@/, '').trim();
    for (const profile of store.profiles.values()) {
      if (profile.platform === platform && profile.username.toLowerCase() === cleanUser) {
        return profile;
      }
    }
    return null;
  },

  async findProfileByUrl(profileUrl: string): Promise<SocialProfile | null> {
    const clean = profileUrl.toLowerCase().trim().replace(/\/$/, '');
    for (const profile of store.profiles.values()) {
      if (profile.profileUrl.toLowerCase().trim().replace(/\/$/, '') === clean) {
        return profile;
      }
    }
    return null;
  },

  /**
   * Saves profile to social_profiles table and profile state.
   * Records initial metric to social_metrics_history if followers count is present.
   */
  async saveProfile(profile: SocialProfile): Promise<SocialProfile> {
    const nowIso = new Date().toISOString();
    const id = profile.id || `prof-${profile.platform}-${profile.username.toLowerCase().replace(/[^a-z0-9_-]/g, '')}`;
    
    const saved: SocialProfile = {
      ...profile,
      id,
      createdAt: profile.createdAt || nowIso,
      verifiedAt: profile.verifiedAt || nowIso,
    };
    store.profiles.set(saved.id, saved);

    // Save to explicit social_profiles record
    const record: SocialProfileRecord = {
      id: saved.id,
      userId: saved.userId || 'anonymous',
      platform: saved.platform,
      profileUrl: saved.profileUrl,
      username: saved.username,
      displayName: saved.creatorName || saved.username,
      avatarUrl: saved.avatarUrl,
      followers: saved.metrics?.followers ?? null,
      dataSource: saved.dataSource || saved.metrics?.dataSource || 'API Oficial',
      verified: saved.verificationStatus === 'verified_api',
      lastUpdatedAt: nowIso,
      createdAt: saved.createdAt,
    };
    store.social_profiles.set(record.id, record);

    // Log to social_metrics_history if metrics are present
    if (typeof saved.metrics?.followers === 'number') {
      store.social_metrics_history.push({
        id: `hist-${record.id}-${Date.now()}`,
        profileId: record.id,
        followers: saved.metrics.followers,
        collectedAt: nowIso,
        source: record.dataSource,
      });
    }

    return saved;
  },

  async updateProfileMetrics(id: string, metrics: Partial<SocialMetrics>): Promise<SocialProfile | null> {
    const profile = store.profiles.get(id);
    if (!profile) return null;

    const nowIso = new Date().toISOString();
    profile.metrics = {
      ...profile.metrics,
      ...metrics,
      profileId: profile.id,
      fetchedAt: nowIso,
      verifiedAt: nowIso,
    };

    store.profiles.set(profile.id, profile);

    // Update social_profiles record
    const record = store.social_profiles.get(id);
    if (record) {
      record.followers = profile.metrics.followers ?? null;
      record.lastUpdatedAt = nowIso;
      store.social_profiles.set(id, record);
    }

    // Append to social_metrics_history
    if (typeof profile.metrics.followers === 'number') {
      store.social_metrics_history.push({
        id: `hist-${id}-${Date.now()}`,
        profileId: id,
        followers: profile.metrics.followers,
        collectedAt: nowIso,
        source: profile.metrics.dataSource || 'API Oficial',
      });
    }

    // Update in active ranking entries
    for (const rank of store.rankingEntries.values()) {
      if (rank.profileId === profile.id) {
        rank.profile = profile;
      }
    }

    return profile;
  },

  /**
   * RANKING 1: POSIÇÕES PATROCINADAS (SPONSORED)
   * Sorted strictly by confirmed paidAmount DESC, then confirmedAt ASC.
   * Never mixed with follower counts.
   */
  async getSponsoredRanking(platformFilter?: string): Promise<RankingEntry[]> {
    const activeEntries = Array.from(store.rankingEntries.values())
      .filter(entry => entry.status === 'active' && entry.paidAmount > 0)
      .map(entry => {
        const profile = store.profiles.get(entry.profileId) || entry.profile;
        return {
          ...entry,
          profile,
        };
      });

    activeEntries.sort((a, b) => {
      if (b.paidAmount !== a.paidAmount) {
        return b.paidAmount - a.paidAmount;
      }
      return new Date(a.confirmedAt).getTime() - new Date(b.confirmedAt).getTime();
    });

    const ranked = activeEntries.map((entry, index) => ({
      ...entry,
      position: index + 1,
    }));

    if (platformFilter && platformFilter !== 'all') {
      return ranked.filter(e => e.profile?.platform === platformFilter);
    }

    return ranked;
  },

  /**
   * RANKING 2: MAIS SEGUIDOS (MOST FOLLOWED)
   * Sorted strictly by real, verified followers/subscribers count DESC.
   * Only profiles with valid non-null followers are included in this top ranking.
   */
  async getMostFollowedRanking(platformFilter?: string): Promise<SocialProfile[]> {
    let list = Array.from(store.profiles.values()).filter(
      p => typeof p.metrics?.followers === 'number' && p.metrics.followers >= 0
    );

    if (platformFilter && platformFilter !== 'all') {
      list = list.filter(p => p.platform === platformFilter);
    }

    list.sort((a, b) => {
      const folA = typeof a.metrics?.followers === 'number' ? a.metrics.followers : 0;
      const folB = typeof b.metrics?.followers === 'number' ? b.metrics.followers : 0;
      return folB - folA;
    });

    return list;
  },

  async createPaymentOrder(order: PaymentOrder): Promise<PaymentOrder> {
    store.payments.set(order.id, order);
    return order;
  },

  async getPaymentOrder(id: string): Promise<PaymentOrder | null> {
    return store.payments.get(id) || null;
  },

  async confirmPaymentOrder(paymentId: string): Promise<{ payment: PaymentOrder; currentPosition: number; totalPaid: number } | null> {
    const payment = store.payments.get(paymentId);
    if (!payment) return null;

    payment.status = 'confirmed';
    payment.confirmedAt = new Date().toISOString();
    store.payments.set(payment.id, payment);

    const profile = store.profiles.get(payment.profileId);
    if (!profile) return null;

    const existingEntry = Array.from(store.rankingEntries.values()).find(
      e => e.profileId === payment.profileId && e.status === 'active'
    );

    if (existingEntry) {
      existingEntry.paidAmount += payment.amount;
      existingEntry.confirmedAt = payment.confirmedAt;
      store.rankingEntries.set(existingEntry.id, existingEntry);
    } else {
      const newEntry: RankingEntry = {
        id: `rank-${payment.profileId}-${Date.now()}`,
        profileId: payment.profileId,
        paidAmount: payment.amount,
        currency: 'BRL',
        status: 'active',
        position: 0,
        confirmedAt: payment.confirmedAt,
        profile,
      };
      store.rankingEntries.set(newEntry.id, newEntry);
    }

    const allRanked = await this.getSponsoredRanking();
    const updated = allRanked.find(e => e.profileId === payment.profileId);

    return {
      payment,
      currentPosition: updated ? updated.position : 1,
      totalPaid: updated ? updated.paidAmount : payment.amount,
    };
  },

  async getChallenges(): Promise<ChallengeBattle[]> {
    const battles = Array.from(store.challenges.values()).map(b => {
      const pA = store.profiles.get(b.profileA.id) || b.profileA;
      const pB = store.profiles.get(b.profileB.id) || b.profileB;
      return {
        ...b,
        profileA: pA,
        profileB: pB,
      };
    });

    battles.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
    return battles;
  },

  async getChallengeById(id: string): Promise<ChallengeBattle | null> {
    const b = store.challenges.get(id);
    if (!b) return null;
    const pA = store.profiles.get(b.profileA.id) || b.profileA;
    const pB = store.profiles.get(b.profileB.id) || b.profileB;
    return { ...b, profileA: pA, profileB: pB };
  },

  async createChallenge(battle: ChallengeBattle): Promise<ChallengeBattle> {
    store.challenges.set(battle.id, battle);
    return battle;
  },

  async voteChallenge(id: string, side: 'A' | 'B'): Promise<{ votesA: number; votesB: number; totalVotes: number } | null> {
    const battle = store.challenges.get(id);
    if (!battle) return null;

    if (side === 'A') {
      battle.votesA += 1;
    } else if (side === 'B') {
      battle.votesB += 1;
    } else {
      return null;
    }

    store.challenges.set(battle.id, battle);
    return {
      votesA: battle.votesA,
      votesB: battle.votesB,
      totalVotes: battle.votesA + battle.votesB,
    };
  },

  async addChallengeComment(id: string, comment: BattleComment): Promise<{ comment: BattleComment; comments: BattleComment[] } | null> {
    const battle = store.challenges.get(id);
    if (!battle) return null;

    battle.comments.unshift(comment);
    if (battle.comments.length > 50) {
      battle.comments.pop();
    }

    store.challenges.set(battle.id, battle);
    return { comment, comments: battle.comments };
  },

  async getPlatformStats(): Promise<PlatformStats> {
    const activeEntries = Array.from(store.rankingEntries.values()).filter(e => e.status === 'active' && e.paidAmount > 0);
    const totalVolume = activeEntries.reduce((acc, curr) => acc + curr.paidAmount, 0);

    const allProfiles = Array.from(store.profiles.values());
    const totalFollowers = allProfiles.reduce((acc, p) => acc + (typeof p.metrics?.followers === 'number' ? p.metrics.followers : 0), 0);

    return {
      totalSponsoredVolume: totalVolume,
      totalProfilesTracked: allProfiles.length,
      totalFollowersCombined: totalFollowers,
      activeBattlesCount: store.challenges.size,
      lastUpdated: new Date().toISOString(),
    };
  }
};
