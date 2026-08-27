import { Platform, VerificationStatus } from '../types';

export function formatFollowers(num: number | null | undefined): string {
  if (num === null || num === undefined) return 'Seguidores não disponíveis';
  if (num >= 1_000_000) {
    const formatted = (num / 1_000_000).toFixed(1).replace('.0', '');
    return `${formatted}M`;
  }
  if (num >= 1_000) {
    const formatted = (num / 1_000).toFixed(1).replace('.0', '');
    return `${formatted}K`;
  }
  return num.toLocaleString('pt-BR');
}

export function formatFullNumber(num: number | null | undefined): string {
  if (num === null || num === undefined) return 'Não disponível';
  return num.toLocaleString('pt-BR');
}


export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(amount);
}

export function getPlatformMeta(platform: Platform): {
  name: string;
  color: string;
  bgColor: string;
  borderColor: string;
  textColor: string;
  iconName: string;
  prefix: string;
} {
  switch (platform) {
    case 'instagram':
      return {
        name: 'Instagram',
        color: 'from-pink-500 via-rose-500 to-amber-500',
        bgColor: 'bg-rose-500/10',
        borderColor: 'border-rose-500/30',
        textColor: 'text-rose-400',
        iconName: 'Instagram',
        prefix: '@',
      };
    case 'youtube':
      return {
        name: 'YouTube',
        color: 'from-red-600 to-red-500',
        bgColor: 'bg-red-500/10',
        borderColor: 'border-red-500/30',
        textColor: 'text-red-400',
        iconName: 'Youtube',
        prefix: '@',
      };
    case 'tiktok':
      return {
        name: 'TikTok',
        color: 'from-cyan-400 to-pink-500',
        bgColor: 'bg-cyan-500/10',
        borderColor: 'border-cyan-500/30',
        textColor: 'text-cyan-400',
        iconName: 'Video',
        prefix: '@',
      };
    case 'facebook':
      return {
        name: 'Facebook',
        color: 'from-blue-600 to-indigo-600',
        bgColor: 'bg-blue-600/10',
        borderColor: 'border-blue-600/30',
        textColor: 'text-blue-400',
        iconName: 'Facebook',
        prefix: '',
      };
    case 'twitch':
      return {
        name: 'Twitch',
        color: 'from-purple-500 to-indigo-500',
        bgColor: 'bg-purple-500/10',
        borderColor: 'border-purple-500/30',
        textColor: 'text-purple-400',
        iconName: 'Tv',
        prefix: '',
      };
    case 'twitter':
      return {
        name: 'X (Twitter)',
        color: 'from-slate-300 to-slate-500',
        bgColor: 'bg-slate-500/10',
        borderColor: 'border-slate-500/30',
        textColor: 'text-slate-300',
        iconName: 'Twitter',
        prefix: '@',
      };
    case 'github':
      return {
        name: 'GitHub',
        color: 'from-emerald-400 to-teal-500',
        bgColor: 'bg-emerald-500/10',
        borderColor: 'border-emerald-500/30',
        textColor: 'text-emerald-400',
        iconName: 'Github',
        prefix: '@',
      };
    case 'linkedin':
      return {
        name: 'LinkedIn',
        color: 'from-blue-600 to-sky-500',
        bgColor: 'bg-blue-500/10',
        borderColor: 'border-blue-500/30',
        textColor: 'text-blue-400',
        iconName: 'Linkedin',
        prefix: 'in/',
      };
    default:
      return {
        name: 'Rede Social',
        color: 'from-zinc-400 to-zinc-600',
        bgColor: 'bg-zinc-500/10',
        borderColor: 'border-zinc-500/30',
        textColor: 'text-zinc-400',
        iconName: 'Globe',
        prefix: '@',
      };
  }
}

export function getVerificationBadgeInfo(status: VerificationStatus): {
  label: string;
  color: string;
  isVerified: boolean;
} {
  switch (status) {
    case 'verified_api':
      return {
        label: 'API Oficial Verificada',
        color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
        isVerified: true,
      };
    case 'partner_verified':
      return {
        label: 'Parceiro Autorizado',
        color: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
        isVerified: true,
      };
    case 'manual_unverified':
    default:
      return {
        label: 'Métrica Manual (Não Verificada)',
        color: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
        isVerified: false,
      };
  }
}
