import React from 'react';
import { Flame, Info, Sparkles, Trophy, Swords, ShieldCheck, DollarSign, Users } from 'lucide-react';
import { PlatformStats } from '../types';
import { formatCurrency, formatFullNumber } from '../utils/formatters';

interface StatsOverviewProps {
  stats: PlatformStats | null;
  selectedPlatform: string;
  onSelectPlatform: (platform: string) => void;
  activeTab: 'sponsored' | 'followers' | 'battles';
}

export const StatsOverview: React.FC<StatsOverviewProps> = ({
  stats,
  selectedPlatform,
  onSelectPlatform,
  activeTab,
}) => {
  const platforms: { id: string; label: string }[] = [
    { id: 'all', label: 'Todas as Redes' },
    { id: 'instagram', label: 'Instagram' },
    { id: 'youtube', label: 'YouTube' },
    { id: 'tiktok', label: 'TikTok' },
    { id: 'twitch', label: 'Twitch' },
    { id: 'twitter', label: 'X (Twitter)' },
    { id: 'github', label: 'GitHub' },
  ];

  return (
    <div className="space-y-4">
      {/* Competitive Bento Hero Banner */}
      <div className="relative rounded-2xl bg-[#111114] border border-gray-800 p-6 sm:p-8 overflow-hidden shadow-2xl">
        {/* Subtle orange radial glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-orange-500/10 via-transparent to-transparent blur-2xl pointer-events-none"></div>

        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-600/10 border border-orange-500/30 text-orange-500 text-[10px] font-black uppercase tracking-widest mb-3">
            <Flame className="w-3.5 h-3.5 fill-orange-500" />
            <span>SOCIAL BATTLE • RANKING & DUELOS</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tighter uppercase italic leading-tight">
            Perfis em destaque — <span className="text-orange-500">posições patrocinadas</span> & duelos públicos.
          </h1>

          <p className="text-xs sm:text-sm text-gray-400 mt-2 leading-relaxed max-w-2xl font-medium">
            Cadastre seu perfil de rede social para participar do ranking oficial ou dispute no ⚔️ Desafio Social. Métricas sincronizadas via integrações oficiais.
          </p>

          {/* Transparent Official Rule Disclaimer */}
          <div className="mt-4 p-3.5 rounded-xl bg-[#16161a] border border-orange-900/30 text-orange-400 text-xs flex items-start gap-2.5">
            <Info className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
            <div className="leading-relaxed text-[11px] font-bold uppercase tracking-wide">
              <strong>REGRA OFICIAL:</strong> POSIÇÕES PATROCINADAS — a posição é definida exclusivamente pelo valor confirmado do destaque (e ordem de confirmação em caso de empate). O número de seguidores NÃO define a posição patrocinada.
            </div>
          </div>
        </div>

        {/* Bento Live Metric Counter Blocks */}
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-gray-800/80">
            <div className="p-3.5 bg-[#16161a] rounded-xl border border-gray-800/60">
              <div className="text-[10px] uppercase font-bold tracking-wider text-gray-500">Total em Destaques</div>
              <div className="text-base sm:text-xl font-black text-emerald-400 font-mono mt-1">
                {formatCurrency(stats.totalSponsoredVolume)}
              </div>
            </div>

            <div className="p-3.5 bg-[#16161a] rounded-xl border border-gray-800/60">
              <div className="text-[10px] uppercase font-bold tracking-wider text-gray-500">Perfis Cadastrados</div>
              <div className="text-base sm:text-xl font-black text-white font-mono mt-1">
                {stats.totalProfilesTracked} <span className="text-xs text-gray-400 font-normal uppercase">criadores</span>
              </div>
            </div>

            <div className="p-3.5 bg-[#16161a] rounded-xl border border-gray-800/60">
              <div className="text-[10px] uppercase font-bold tracking-wider text-gray-500">Audiência Monitorada</div>
              <div className="text-base sm:text-xl font-black text-orange-500 font-mono mt-1">
                {formatFullNumber(stats.totalFollowersCombined)}
              </div>
            </div>

            <div className="p-3.5 bg-[#16161a] rounded-xl border border-gray-800/60">
              <div className="text-[10px] uppercase font-bold tracking-wider text-gray-500">Desafios Ativos</div>
              <div className="text-base sm:text-xl font-black text-purple-400 font-mono mt-1">
                {stats.activeBattlesCount} <span className="text-xs text-gray-400 font-normal uppercase">duelos</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Filter by Platform Tabs */}
      {activeTab !== 'battles' && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
          {platforms.map((p) => {
            const isSelected = selectedPlatform === p.id;
            return (
              <button
                key={p.id}
                onClick={() => onSelectPlatform(p.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all border cursor-pointer ${
                  isSelected
                    ? 'bg-white text-black border-white shadow-md'
                    : 'bg-[#111114] border-gray-800 text-gray-400 hover:text-white hover:bg-gray-800'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
