import crypto from 'node:crypto';

// Serverless-compatible authentication & cryptographic token verification
// Uses standard AUTH_SECRET from environment variables

function getAuthSecret(): string {
  return process.env.AUTH_SECRET || 'default-fallback-social-battle-secret-key-32-chars';
}

export interface UserSession {
  userId: string;
  username?: string;
  role: 'user' | 'creator' | 'admin';
  iat: number;
  exp: number;
}

/**
 * Sign a payload with HMAC SHA-256
 */
export function createSignedToken(payload: Omit<UserSession, 'iat' | 'exp'>, expiresInSeconds: number = 86400 * 7): string {
  const secret = getAuthSecret();
  const now = Math.floor(Date.now() / 1000);
  const session: UserSession = {
    ...payload,
    iat: now,
    exp: now + expiresInSeconds,
  };

  const encodedPayload = Buffer.from(JSON.stringify(session)).toString('base64url');
  const signature = crypto.createHmac('sha256', secret).update(encodedPayload).digest('base64url');

  return `${encodedPayload}.${signature}`;
}

/**
 * Verify and decode an HMAC SHA-256 signed token
 */
export function verifySignedToken(token: string): { valid: boolean; session?: UserSession; error?: string } {
  try {
    if (!token || typeof token !== 'string') {
      return { valid: false, error: 'Token não fornecido.' };
    }

    const parts = token.split('.');
    if (parts.length !== 2) {
      return { valid: false, error: 'Formato de token inválido.' };
    }

    const [encodedPayload, signature] = parts;
    const secret = getAuthSecret();
    const expectedSignature = crypto.createHmac('sha256', secret).update(encodedPayload).digest('base64url');

    if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))) {
      return { valid: false, error: 'Assinatura criptográfica inválida.' };
    }

    const decoded = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf-8')) as UserSession;
    const now = Math.floor(Date.now() / 1000);

    if (decoded.exp && decoded.exp < now) {
      return { valid: false, error: 'Sessão expirada. Faça login novamente.' };
    }

    return { valid: true, session: decoded };
  } catch (err) {
    return { valid: false, error: 'Falha na validação do token.' };
  }
}

/**
 * Extract Bearer token from Request Headers
 */
export function extractAuthToken(req: any): string | null {
  const authHeader = req.headers?.authorization || req.headers?.Authorization;
  if (!authHeader || typeof authHeader !== 'string') {
    return null;
  }

  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1] : null;
}
