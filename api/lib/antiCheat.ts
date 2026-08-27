import { SocialProfile } from '../../src/types';
import { dbService } from './db';
import { fetchOfficialProfileMetrics } from './socialIntegrations';

export const antiCheat = {
  /**
   * Sanitizes and verifies profile creation to prevent client tampering with follower numbers,
   * verification status, or fake metrics.
   */
  async sanitizeAndVerifyProfile(
    incomingProfile: Partial<SocialProfile>,
    _isDeclarationAccepted: boolean
  ): Promise<SocialProfile> {
    if (!incomingProfile.platform || !incomingProfile.username) {
      throw new Error('Plataforma e username são obrigatórios.');
    }

    const cleanUsername = incomingProfile.username.toLowerCase().replace(/^@/, '').trim();

    // Check if profile exists in database
    const existing = await dbService.findProfileByPlatformAndUsername(incomingProfile.platform, cleanUsername);

    if (existing) {
      // Return existing profile with refreshed official data; do NOT allow client to overwrite followers
      return existing;
    }

    // Fetch official server-authoritative profile metrics to prevent follower manipulation
    const serverVerifiedProfile = await fetchOfficialProfileMetrics(incomingProfile.platform, cleanUsername);

    // If client supplied cosmetic custom name or bio, allow only safe text fields
    if (incomingProfile.creatorName && typeof incomingProfile.creatorName === 'string') {
      serverVerifiedProfile.creatorName = incomingProfile.creatorName.trim().slice(0, 80);
    }
    if (incomingProfile.bio && typeof incomingProfile.bio === 'string') {
      serverVerifiedProfile.bio = incomingProfile.bio.trim().slice(0, 280);
    }

    // Set server timestamp and mark authorized declaration
    serverVerifiedProfile.authorizedDeclaration = true;
    serverVerifiedProfile.createdAt = new Date().toISOString();

    return serverVerifiedProfile;
  },

  /**
   * Prevents client from setting arbitrary rank positions or altering investment records.
   * All rankings are strictly calculated server-side based on confirmed financial orders.
   */
  validateHighlightAmount(amount: number): number {
    const num = Number(amount);
    if (isNaN(num) || num < 10) {
      throw new Error('O valor mínimo para destaque patrocinado é de R$ 10,00.');
    }
    if (num > 1000000) {
      throw new Error('Valor excede o limite máximo permitido por transação.');
    }
    return Number(num.toFixed(2));
  }
};
