import {
  Platform,
  SocialProfile,
  RankingEntry,
  PaymentOrder,
  ChallengeBattle,
  PlatformStats
} from '../types';

let currentAuthToken: string | null = null;

export const api = {
  setAuthToken(token: string | null) {
    currentAuthToken = token;
    if (token) {
      localStorage.setItem('sb_auth_token', token);
    } else {
      localStorage.removeItem('sb_auth_token');
    }
  },

  getAuthToken(): string | null {
    if (!currentAuthToken && typeof window !== 'undefined') {
      currentAuthToken = localStorage.getItem('sb_auth_token');
    }
    return currentAuthToken;
  },

  getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    const token = this.getAuthToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  },

  // 1. Fetch & Inspect official profile metrics
  async inspectProfile(query: string, platform?: Platform): Promise<{ found: boolean; isExisting: boolean; profile: SocialProfile }> {
    const params = new URLSearchParams({ query });
    if (platform) params.append('platform', platform);
    
    // Serverless endpoint /api/profile/fetch
    const res = await fetch(`/api/profile/fetch?${params.toString()}`, {
      headers: this.getHeaders(),
    });
    
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Erro ao consultar perfil.' }));
      throw new Error(err.error || 'Erro na consulta');
    }
    return res.json();
  },

  // 2. Register verified profile
  async registerProfile(profile: SocialProfile, authorizedDeclaration: boolean): Promise<{ profile: SocialProfile; message: string }> {
    const res = await fetch('/api/profiles', {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ profile, authorizedDeclaration }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Falha ao cadastrar perfil.' }));
      throw new Error(err.error || 'Erro no cadastro');
    }
    return res.json();
  },

  // 3. Create sponsored highlight payment order
  async createPayment(profileId: string, amount: number, paymentMethod: 'pix' | 'credit_card' = 'pix'): Promise<{ order: PaymentOrder; message: string }> {
    const res = await fetch('/api/payments', {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ profileId, amount, paymentMethod }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Falha ao criar pagamento.' }));
      throw new Error(err.error || 'Erro no pagamento');
    }
    return res.json();
  },

  // 4. Confirm payment
  async confirmPayment(paymentId: string): Promise<{ success: boolean; message: string; payment: PaymentOrder; currentPosition: number; totalPaid: number }> {
    const res = await fetch('/api/payments?action=confirm', {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ paymentId }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Falha ao confirmar pagamento.' }));
      throw new Error(err.error || 'Erro na confirmação');
    }
    return res.json();
  },

  // 5. Sponsored Ranking (💰 EM DESTAQUE)
  async getSponsoredRanking(platform: string = 'all'): Promise<{
    disclaimer: string;
    platform: string;
    totalEntries: number;
    ranking: RankingEntry[];
    lastUpdated: string;
  }> {
    const res = await fetch(`/api/ranking?type=sponsored&platform=${platform}`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error('Erro ao carregar ranking patrocinado');
    return res.json();
  },

  // 6. Most Followed Ranking (👥 MAIS SEGUIDOS)
  async getMostFollowedRanking(platform: string = 'all'): Promise<{
    disclaimer: string;
    platform: string;
    totalProfiles: number;
    profiles: SocialProfile[];
    lastUpdated: string;
  }> {
    const res = await fetch(`/api/ranking?type=most-followed&platform=${platform}`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error('Erro ao carregar ranking de mais seguidos');
    return res.json();
  },

  // 7. Refresh metrics
  async refreshMetrics(profileId: string): Promise<{ success: boolean; metrics: any }> {
    const res = await fetch(`/api/profiles?action=refresh&id=${profileId}`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error('Erro ao atualizar métricas');
    return res.json();
  },

  // 8. Challenges (Desafios Sociais 1v1)
  async getChallenges(): Promise<{ battles: ChallengeBattle[] }> {
    const res = await fetch('/api/challenge', {
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error('Erro ao carregar desafios');
    return res.json();
  },

  async createChallenge(profileAId: string, profileBId: string, title?: string, category?: string): Promise<{ battle: ChallengeBattle; message: string }> {
    const res = await fetch('/api/challenge', {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ profileAId, profileBId, title, category }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Erro ao criar desafio' }));
      throw new Error(err.error || 'Erro na criação');
    }
    return res.json();
  },

  async voteInBattle(battleId: string, side: 'A' | 'B'): Promise<{ success: boolean; votesA: number; votesB: number; totalVotes: number }> {
    const res = await fetch(`/api/challenge?action=vote&id=${battleId}`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ side }),
    });
    if (!res.ok) throw new Error('Erro ao registrar voto');
    return res.json();
  },

  async commentInBattle(battleId: string, author: string, text: string, side: 'A' | 'B'): Promise<{ success: boolean; comment: any; comments: any[] }> {
    const res = await fetch(`/api/challenge?action=comment&id=${battleId}`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ author, text, side }),
    });
    if (!res.ok) throw new Error('Erro ao enviar comentário');
    return res.json();
  },

  // 9. Auth endpoint
  async authenticateUser(userId?: string, username?: string, role: 'user' | 'creator' | 'admin' = 'user'): Promise<{ token: string; session: any }> {
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, username, role }),
    });
    if (!res.ok) throw new Error('Falha na autenticação');
    const data = await res.json();
    if (data.token) {
      this.setAuthToken(data.token);
    }
    return data;
  },

  // 10. Platform Global Stats
  async getStats(): Promise<PlatformStats> {
    const res = await fetch('/api/stats', {
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error('Erro ao carregar estatísticas');
    return res.json();
  }
};
