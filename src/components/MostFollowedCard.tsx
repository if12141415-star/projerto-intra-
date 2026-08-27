import React from 'react';
import { ExternalLink, Users, CheckCircle2, Swords } from 'lucide-react';
import { SocialProfile } from '../types';
import { OfficialAvatar } from './OfficialAvatar';
import {
  formatFullNumber,
  getPlatformMeta,
  getVerificationBadgeInfo
} from '../utils/formatters';

interface MostFollowedCardProps {
  profile: SocialProfile;
  position: number;
  maxFollowers: number;
  onSelectForBattle?: (profileId: string) => void;
  onViewDetails?: (profile: SocialProfile) => void;
}

export const MostFollowedCard: React.FC<MostFollowedCardProps> = ({
  profile,
  position,
  maxFollowers,
  onSelectForBattle,
  onViewDetails,
}) => {
  const platformMeta = getPlatformMeta(profile.platform);
  const badgeInfo = getVerificationBadgeInfo(profile.verificationStatus);
  const followers = profile.metrics?.followers;
  const hasFollowers = typeof followers === 'number';
  const percentageOfTop = hasFollowers && maxFollowers > 0 ? Math.min(100, (followers / maxFollowers) * 100) : 100;

  const isPodium1 = position === 1;
  const isPodium2 = position === 2;
  const isPodium3 = position === 3;

  const positionFormatted = position < 10 ? `0${position}` : `${position}`;

  return (
    <div
      id={`most-followed-card-${profile.id}`}
      className={`relative rounded-2xl p-4 sm:p-5 transition-all duration-300 ${
        isPodium1
          ? 'bg-[#111114] border-2 border-orange-500 shadow-xl shadow-orange-500/10'
          : isPodium2
          ? 'bg-[#111114] border border-gray-700 shadow-md'
          : isPodium3
          ? 'bg-[#111114] border border-gray-700/80 shadow-sm'
          : 'bg-[#111114] border border-gray-800 hover:border-gray-700'
      }`}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Left column: Rank & Profile */}
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          {/* Position number */}
          <div
            className={`text-xl sm:text-2xl font-black italic tracking-tighter w-8 text-center shrink-0 ${
              isPodium1
                ? 'text-orange-500'
                : isPodium2
                ? 'text-gray-300'
                : isPodium3
                ? 'text-amber-500'
                : 'text-gray-600'
            }`}
          >
            {positionFormatted}
          </div>

          {/* Official Avatar */}
          <OfficialAvatar
            avatarUrl={profile.avatarUrl}
            platform={profile.platform}
            creatorName={profile.creatorName}
            size="md"
            className={isPodium1 ? 'ring-2 ring-orange-500' : ''}
          />

          {/* Info */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h4
                className="text-sm sm:text-base font-bold text-white truncate cursor-pointer hover:text-orange-400"
                onClick={() => onViewDetails?.(profile)}
              >
                {profile.creatorName}
              </h4>
              {profile.isPlatformVerified && (
                <CheckCircle2 className="w-3.5 h-3.5 fill-sky-400 text-black shrink-0" />
              )}
              <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border ${platformMeta.bgColor} ${platformMeta.borderColor} ${platformMeta.textColor}`}>
                {platformMeta.name}
              </span>
            </div>

            <p className="text-xs text-gray-400 font-semibold mt-0.5">
              {platformMeta.prefix}{profile.username}
            </p>

            <div className="flex items-center gap-2 mt-1.5 text-[10px] text-gray-500 flex-wrap">
              <span className={`px-1.5 py-0.2 rounded border text-[9px] font-semibold uppercase ${badgeInfo.color}`}>
                {badgeInfo.label}
              </span>
              <span>•</span>
              <span className="truncate">
                Fonte: {profile.metrics?.dataSource || profile.dataSource || 'API Oficial'}
              </span>
              {profile.verifiedAt && (
                <>
                  <span>•</span>
                  <span>Verificado em {new Date(profile.verifiedAt).toLocaleDateString('pt-BR')}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right column: Followers metric & meter bar */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 shrink-0">
          <div className="text-left sm:text-right min-w-[140px]">
            <div className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Contagem Oficial</div>
            <div className="text-base sm:text-lg font-black text-orange-500 font-mono flex items-center sm:justify-end gap-1.5">
              <Users className="w-3.5 h-3.5 text-orange-500" />
              <span>{hasFollowers ? formatFullNumber(followers) : 'Seguidores não disponíveis'}</span>
            </div>
            {hasFollowers && (
              <>
                <div className="text-[10px] text-gray-500 mt-0.5 uppercase font-semibold">
                  {percentageOfTop.toFixed(0)}% do topo
                </div>

                {/* Follower progress bar */}
                <div className="w-full bg-[#16161a] border border-gray-800 rounded-full h-1.5 mt-1 overflow-hidden">
                  <div
                    className="bg-orange-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${percentageOfTop}%` }}
                  ></div>
                </div>
              </>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2">
            {onSelectForBattle && (
              <button
                id={`btn-battle-profile-${profile.id}`}
                onClick={() => onSelectForBattle(profile.id)}
                className="px-2.5 py-1.5 rounded-lg bg-[#16161a] hover:bg-gray-800 text-gray-300 hover:text-white border border-gray-800 transition-all cursor-pointer text-xs font-bold uppercase"
                title="Desafiar no VS"
              >
                <Swords className="w-3.5 h-3.5 text-orange-400" />
              </button>
            )}

            <a
              id={`btn-open-profile-${profile.id}`}
              href={profile.profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-black text-[11px] font-black uppercase tracking-wide hover:bg-orange-500 hover:text-white transition-all shadow-sm"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Visitar</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

