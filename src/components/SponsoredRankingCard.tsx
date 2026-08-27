import React from 'react';
import {
  ExternalLink,
  Flame,
  Crown,
  TrendingUp,
  RefreshCw,
  Swords,
  DollarSign,
  Users,
  CheckCircle2,
  Sparkles
} from 'lucide-react';
import { RankingEntry } from '../types';
import { OfficialAvatar } from './OfficialAvatar';
import {
  formatCurrency,
  formatFollowers,
  formatFullNumber,
  getPlatformMeta,
  getVerificationBadgeInfo
} from '../utils/formatters';

interface SponsoredRankingCardProps {
  entry: RankingEntry;
  onSelectForBattle?: (profileId: string) => void;
  onBoostProfile?: (entry: RankingEntry) => void;
  onRefreshMetrics?: (profileId: string) => void;
  onViewDetails?: (profile: RankingEntry['profile']) => void;
  isRefreshing?: boolean;
}

export const SponsoredRankingCard: React.FC<SponsoredRankingCardProps> = ({
  entry,
  onSelectForBattle,
  onBoostProfile,
  onRefreshMetrics,
  onViewDetails,
  isRefreshing = false,
}) => {
  const { position, paidAmount, profile } = entry;
  const platformMeta = getPlatformMeta(profile.platform);
  const badgeInfo = getVerificationBadgeInfo(profile.verificationStatus);

  const isPodium1 = position === 1;
  const isPodium2 = position === 2;
  const isPodium3 = position === 3;
  const isTop3 = position <= 3;

  const positionFormatted = position < 10 ? `0${position}` : `${position}`;

  return (
    <div
      id={`sponsored-card-${profile.id}`}
      className={`relative group rounded-2xl transition-all duration-300 overflow-hidden flex flex-col justify-between ${
        isPodium1
          ? 'bg-[#111114] border-2 border-orange-500 shadow-xl shadow-orange-500/10'
          : isPodium2
          ? 'bg-[#111114] border border-gray-700 shadow-lg'
          : isPodium3
          ? 'bg-[#111114] border border-gray-700/80 shadow-md'
          : 'bg-[#111114] border border-gray-800 hover:border-gray-700'
      }`}
    >
      {/* Top Banner Accent for Top 1 */}
      {isPodium1 && (
        <div className="bg-orange-600 px-4 py-1 text-center text-white font-black text-[11px] uppercase tracking-widest flex items-center justify-center gap-1.5">
          <Flame className="w-3.5 h-3.5 fill-white" />
          <span>Líder Absoluto do Ranking Patrocinado</span>
          <Flame className="w-3.5 h-3.5 fill-white" />
        </div>
      )}

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Header Row: Rank Number & Paid Amount Badge */}
          <div className="flex items-center justify-between gap-3 mb-4 pb-3 border-b border-gray-800/80">
            <div className="flex items-center gap-3">
              <div className={`text-xl sm:text-2xl font-black italic tracking-tighter w-8 text-center ${
                isPodium1 ? 'text-orange-500' : isPodium2 ? 'text-gray-300' : isPodium3 ? 'text-amber-500' : 'text-gray-600'
              }`}>
                {positionFormatted}
              </div>

              <div className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${platformMeta.bgColor} ${platformMeta.borderColor} ${platformMeta.textColor}`}>
                {platformMeta.name}
              </div>

              {profile.isPlatformVerified && (
                <span className="flex items-center gap-1 text-[10px] text-sky-400 bg-sky-500/10 border border-sky-500/20 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                  <CheckCircle2 className="w-3 h-3 fill-sky-400 text-black" />
                  Oficial
                </span>
              )}
            </div>

            {/* Sponsored Amount Badge */}
            <div className="text-right">
              <div className="text-[9px] uppercase font-bold text-gray-500 tracking-wider">Investimento</div>
              <div className="text-xs sm:text-sm font-black text-orange-400 font-mono uppercase tracking-tight">
                {formatCurrency(paidAmount)}
              </div>
            </div>
          </div>

          {/* Profile Info Section */}
          <div className="flex items-start gap-3.5">
            {/* Official Avatar or Neutral Platform Icon */}
            <OfficialAvatar
              avatarUrl={profile.avatarUrl}
              platform={profile.platform}
              creatorName={profile.creatorName}
              size="lg"
              className={isPodium1 ? 'ring-2 ring-orange-500' : ''}
            />

            {/* Details */}
            <div className="flex-1 min-w-0">
              <h3
                className="text-sm sm:text-base font-bold text-white truncate hover:text-orange-400 transition-colors cursor-pointer"
                onClick={() => onViewDetails?.(profile)}
              >
                {profile.creatorName}
              </h3>

              <p className="text-xs font-semibold text-gray-400 flex items-center gap-1 mt-0.5">
                <span>{platformMeta.prefix}{profile.username}</span>
              </p>

              {/* Metrics pills */}
              <div className="flex items-center gap-2 mt-2 flex-wrap text-[10px] text-gray-400 font-semibold uppercase">
                {profile.metrics?.followers !== null && profile.metrics?.followers !== undefined ? (
                  <span className="text-white font-bold">{formatFullNumber(profile.metrics.followers)} seguidores</span>
                ) : (
                  <span className="text-neutral-500">Seguidores não disponíveis</span>
                )}
                {profile.metrics?.engagementRate && (
                  <>
                    <span className="text-gray-700">•</span>
                    <span className="text-emerald-400 font-bold">{profile.metrics.engagementRate}% engaj.</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons Bento Row */}
        <div className="mt-4 pt-3 border-t border-gray-800/80 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            <a
              id={`btn-visitar-perfil-${profile.id}`}
              href={profile.profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-white text-black text-[11px] font-black uppercase tracking-wide hover:bg-orange-500 hover:text-white transition-all flex items-center gap-1.5"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Visitar</span>
            </a>

            {onSelectForBattle && (
              <button
                id={`btn-desafio-vs-${profile.id}`}
                onClick={() => onSelectForBattle(profile.id)}
                className="px-2.5 py-1.5 rounded-lg bg-[#16161a] border border-gray-800 text-gray-300 hover:text-white hover:border-gray-700 text-[11px] font-bold uppercase tracking-wider transition-all flex items-center gap-1 cursor-pointer"
                title="Desafiar no VS"
              >
                <Swords className="w-3 h-3 text-orange-400" />
                <span>VS</span>
              </button>
            )}

            {onRefreshMetrics && (
              <button
                id={`btn-refresh-metrics-${profile.id}`}
                onClick={() => onRefreshMetrics(profile.id)}
                disabled={isRefreshing}
                className="p-1.5 text-gray-500 hover:text-gray-300 bg-[#16161a] border border-gray-800 rounded-lg transition-colors cursor-pointer"
                title="Sincronizar métricas"
              >
                <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin text-orange-500' : ''}`} />
              </button>
            )}
          </div>

          {onBoostProfile && (
            <button
              id={`btn-superar-lance-${profile.id}`}
              onClick={() => onBoostProfile(entry)}
              className="px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-[11px] font-black uppercase tracking-wider transition-all shadow-md shadow-orange-600/20 cursor-pointer flex items-center gap-1.5"
            >
              <Flame className="w-3 h-3 fill-white" />
              <span>Superar Posição</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

