export function parseFollowersCount(text: string | null | undefined): number | null {
  if (!text) return null;
  const clean = text
    .replace(/\u00A0/g, ' ')
    .replace(/subscribers|inscritos|seguidores|followers/gi, '')
    .trim();

  if (!clean) return null;

  // Check for Portuguese "mil", "mi", "milhões", "milhoes", "k", "m", "b"
  const ptMil = clean.match(/^([\d.,]+)\s*mil$/i);
  if (ptMil) {
    const val = parseFloat(ptMil[1].replace(/\./g, '').replace(',', '.'));
    return isNaN(val) ? null : Math.round(val * 1_000);
  }

  const ptMilhoes = clean.match(/^([\d.,]+)\s*(?:mi|milh[oõ]es|milhao|milhão)$/i);
  if (ptMilhoes) {
    const val = parseFloat(ptMilhoes[1].replace(/\./g, '').replace(',', '.'));
    return isNaN(val) ? null : Math.round(val * 1_000_000);
  }

  // Check for K, M, B multipliers (e.g. 1.5M, 240K, 3.2B)
  const kmb = clean.match(/^([\d.,]+)\s*([KMBkmb])$/i);
  if (kmb) {
    let base = parseFloat(kmb[1].replace(',', '.'));
    const unit = kmb[2].toUpperCase();
    if (isNaN(base)) return null;
    if (unit === 'K') base *= 1_000;
    if (unit === 'M') base *= 1_000_000;
    if (unit === 'B') base *= 1_000_000_000;
    return Math.round(base);
  }

  // Plain numbers with thousand separators (e.g. "1,250,400" or "1.250.400" or "1250")
  const numericOnly = clean.replace(/[^0-9]/g, '');
  if (numericOnly.length > 0) {
    const parsed = parseInt(numericOnly, 10);
    return isNaN(parsed) ? null : parsed;
  }

  return null;
}

export function formatSafeAvatarUrl(url: string | null | undefined): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (trimmed.length < 5) return null;
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) return null;
  // Exclude placeholder and AI avatars
  if (trimmed.includes('dicebear') || trimmed.includes('pravatar') || trimmed.includes('placeholder')) {
    return null;
  }
  return trimmed;
}
