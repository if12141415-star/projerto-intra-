import React from 'react';
import {
  X,
  ExternalLink,
  Users,
  TrendingUp,
  Calendar,
  ShieldCheck,
  Flame,
  CheckCircle2,
  Sparkles,
  Swords,
  Clock
} from 'lucide-react';
import { SocialProfile } from '../types';
import { OfficialAvatar } from './OfficialAvatar';
import {
  formatCurrency,
  formatFollowers,
  formatFullNumber,
  getPlatformMeta,
  getVerificationBadgeInfo
} from '../utils/formatters';

interface ProfileDetailsModalProps {
  profile: SocialProfile | null;
  isOpen: boolean;
  onClose: () => void;
  onHighlightProfile: (profile: SocialProfile) => void;
  onBattleProfile: (profileId: string) => void;
}

export const ProfileDetailsModal: React.FC<ProfileDetailsModalProps> = ({
  profile,
  isOpen,
  onClose,
  onHighlightProfile,
  onBattleProfile,
}) => {
  if (!isOpen || !profile) return null;

  const platformMeta = getPlatformMeta(profile.platform);
  const badgeInfo = getVerificationBadgeInfo(profile.verificationStatus);
  const followers = profile.metrics?.followers;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="relative w-full max-w-lg bg-[#111114] border border-gray-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 bg-[#16161a] border-b border-gray-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="px-3 py-0.5 rounded-full bg-[#0a0a0b] border border-gray-800 text-orange-400 text-[11px] font-bold uppercase tracking-wider">
              {platformMeta.name}
            </span>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Main profile banner */}
          <div className="flex items-start gap-4">
            <OfficialAvatar
              avatarUrl={profile.avatarUrl}
              platform={profile.platform}
              creatorName={profile.creatorName}
              size="xl"
              showUnavailableText={true}
            />

            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-lg font-black text-white uppercase italic tracking-tight">{profile.creatorName}</h3>
                {profile.isPlatformVerified && (
                  <CheckCircle2 className="w-4 h-4 fill-orange-500 text-black" />
                )}
              </div>
              <p className="text-xs font-semibold text-orange-400 font-mono mt-0.5">
                {platformMeta.prefix}{profile.username}
              </p>
              {profile.category && (
                <span className="inline-block px-2 py-0.5 rounded-md bg-[#16161a] border border-gray-800 text-[10px] text-gray-300 font-bold uppercase tracking-wider mt-1.5">
                  {profile.category}
                </span>
              )}
            </div>
          </div>

          {profile.bio && (
            <p className="text-xs text-gray-300 leading-relaxed bg-[#0a0a0b] p-3.5 rounded-xl border border-gray-800">
              {profile.bio}
            </p>
          )}

          {/* Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="p-3 bg-[#16161a] rounded-xl border border-gray-800">
              <div className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Seguidores</div>
              <div className="text-sm font-black text-white font-mono mt-0.5">
                {typeof followers === 'number' ? formatFullNumber(followers) : 'Não disponível'}
              </div>
            </div>

            <div className="p-3 bg-[#16161a] rounded-xl border border-gray-800">
              <div className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Engajamento</div>
              <div className="text-sm font-black text-white font-mono mt-0.5">
                {profile.metrics?.engagementRate ? `${profile.metrics.engagementRate}%` : 'Não disponível'}
              </div>
            </div>

            <div className="p-3 bg-[#16161a] rounded-xl border border-gray-800">
              <div className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Conteúdos</div>
              <div className="text-sm font-black text-white font-mono mt-0.5">
                {typeof profile.metrics?.postsOrVideos === 'number' ? formatFullNumber(profile.metrics.postsOrVideos) : 'Não disponível'}
              </div>
            </div>
          </div>

          {/* Data Source & Timestamp Verification */}
          <div className="p-3.5 bg-[#0a0a0b] rounded-xl border border-gray-800 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Status de Verificação:</span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${badgeInfo.color}`}>
                {badgeInfo.label}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-gray-400">Origem da Métrica (dataSource):</span>
              <span className="text-gray-200 font-semibold">{profile.metrics?.dataSource || profile.dataSource || 'API Oficial'}</span>
            </div>

            <div className="flex items-center justify-between text-[11px] text-gray-500 pt-1.5 border-t border-gray-800">
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" /> Última Sincronização (verifiedAt):
              </span>
              <span>{new Date(profile.metrics?.verifiedAt || profile.metrics?.fetchedAt || profile.verifiedAt || profile.createdAt).toLocaleString('pt-BR')}</span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2.5">
            <a
              href={profile.profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 py-2.5 bg-[#16161a] hover:bg-gray-800 text-gray-200 text-xs font-bold uppercase tracking-wider rounded-xl flex items-center justify-center gap-1.5 transition-all border border-gray-800"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Abrir no {platformMeta.name}</span>
            </a>

            <button
              onClick={() => {
                onClose();
                onHighlightProfile(profile);
              }}
              className="flex-1 py-2.5 bg-orange-600 hover:bg-orange-500 text-white text-xs font-black uppercase tracking-wider rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-orange-600/20 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Patrocinar Destaque</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

