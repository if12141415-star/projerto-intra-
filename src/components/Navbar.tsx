import React from 'react';
import { Flame, Swords, Trophy, Sparkles, PlusCircle } from 'lucide-react';
import { PlatformStats } from '../types';
import { formatCurrency, formatFullNumber } from '../utils/formatters';

interface NavbarProps {
  activeTab: 'sponsored' | 'followers' | 'battles';
  setActiveTab: (tab: 'sponsored' | 'followers' | 'battles') => void;
  onOpenHighlightModal: () => void;
  stats: PlatformStats | null;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onOpenHighlightModal,
  stats
}) => {
  return (
    <header id="main-header" className="sticky top-0 z-40 w-full border-b border-gray-800 bg-[#0d0d0f]/95 backdrop-blur-md">
      {/* Top micro ticker */}
      <div className="bg-[#0a0a0b] px-4 py-1.5 border-b border-gray-800/80 text-[11px] text-gray-400 flex items-center justify-between overflow-x-auto">
        <div className="flex items-center gap-3 font-semibold uppercase tracking-wider whitespace-nowrap">
          <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-orange-600/10 border border-orange-500/30 text-orange-500 text-[10px] font-black tracking-widest">
            <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse"></span>
            LIVE
          </span>
          <span className="text-gray-300">🔥 Top Destaque em Tempo Real</span>
          <span className="text-gray-700 hidden md:inline">•</span>
          <span className="hidden md:inline text-gray-400">APIs Oficiais e Métricas Verificadas</span>
        </div>
        {stats && (
          <div className="hidden lg:flex items-center gap-4 text-[10px] uppercase font-bold tracking-wider text-gray-400 whitespace-nowrap">
            <span>Pool em Disputa: <strong className="text-emerald-400 font-mono">{formatCurrency(stats.totalSponsoredVolume)}</strong></span>
            <span className="text-gray-700">•</span>
            <span>Seguidores Monitorados: <strong className="text-orange-400 font-mono">{formatFullNumber(stats.totalFollowersCombined)}</strong></span>
          </div>
        )}
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo - Bento Diamond Emblem */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveTab('sponsored')}
            className="flex items-center gap-3 group text-left cursor-pointer focus:outline-none"
            id="brand-logo-btn"
          >
            <div className="w-8 h-8 bg-orange-600 rotate-45 flex items-center justify-center shadow-lg shadow-orange-600/30 group-hover:scale-105 transition-transform">
              <span className="-rotate-45 font-black text-white text-xl italic">S</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-black tracking-tighter uppercase italic text-white">
                  Social<span className="text-orange-500">Battle</span>
                </span>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-orange-600/10 text-orange-500 border border-orange-500/30 tracking-widest">
                  PRO
                </span>
              </div>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider hidden sm:block">Top Social & Destaques Patrocinados</p>
            </div>
          </button>
        </div>

        {/* Main Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-1 bg-[#111114] border border-gray-800 rounded-full p-1" id="nav-tabs">
          <button
            id="tab-sponsored-btn"
            onClick={() => setActiveTab('sponsored')}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest transition-all cursor-pointer ${
              activeTab === 'sponsored'
                ? 'bg-orange-600 text-white shadow-md shadow-orange-600/20'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Destaque</span>
          </button>

          <button
            id="tab-followers-btn"
            onClick={() => setActiveTab('followers')}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest transition-all cursor-pointer ${
              activeTab === 'followers'
                ? 'bg-orange-600 text-white shadow-md shadow-orange-600/20'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Mais Seguidos</span>
          </button>

          <button
            id="tab-battles-btn"
            onClick={() => setActiveTab('battles')}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest transition-all cursor-pointer ${
              activeTab === 'battles'
                ? 'bg-orange-600 text-white shadow-md shadow-orange-600/20'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Swords className="w-3.5 h-3.5 text-orange-400" />
            <span>Batalhas</span>
          </button>
        </nav>

        {/* Action Button - High contrast bento button */}
        <div className="flex items-center gap-3">
          <button
            id="btn-destacar-perfil-header"
            onClick={onOpenHighlightModal}
            className="bg-white text-black px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wide hover:bg-orange-500 hover:text-white transition-all shadow-md active:scale-95 cursor-pointer flex items-center gap-2"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Criar Perfil / Destacar</span>
          </button>
        </div>
      </div>

      {/* Mobile Nav bar bottom */}
      <div className="md:hidden flex items-center justify-around bg-[#0d0d0f] border-t border-gray-800 py-2 px-2">
        <button
          onClick={() => setActiveTab('sponsored')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-[10px] font-bold uppercase tracking-wider ${
            activeTab === 'sponsored' ? 'text-orange-500 bg-orange-600/10' : 'text-gray-400'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Destaques</span>
        </button>
        <button
          onClick={() => setActiveTab('followers')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-[10px] font-bold uppercase tracking-wider ${
            activeTab === 'followers' ? 'text-orange-500 bg-orange-600/10' : 'text-gray-400'
          }`}
        >
          <Trophy className="w-4 h-4" />
          <span>Seguidores</span>
        </button>
        <button
          onClick={() => setActiveTab('battles')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-[10px] font-bold uppercase tracking-wider ${
            activeTab === 'battles' ? 'text-orange-500 bg-orange-600/10' : 'text-gray-400'
          }`}
        >
          <Swords className="w-4 h-4" />
          <span>Batalhas</span>
        </button>
      </div>
    </header>
  );
};
