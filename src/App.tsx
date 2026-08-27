import React, { useState, useEffect, useCallback } from 'react';
import {
  Sparkles,
  Trophy,
  Swords,
  Flame,
  PlusCircle,
  RefreshCw,
  Search,
  Filter,
  ShieldCheck,
  AlertCircle,
  HelpCircle,
  ExternalLink,
  Users,
  Award
} from 'lucide-react';
import {
  SocialProfile,
  RankingEntry,
  ChallengeBattle,
  PlatformStats
} from './types';
import { api } from './services/api';
import { Navbar } from './components/Navbar';
import { StatsOverview } from './components/StatsOverview';
import { SponsoredRankingCard } from './components/SponsoredRankingCard';
import { MostFollowedCard } from './components/MostFollowedCard';
import { SocialBattleArena } from './components/SocialBattleArena';
import { HighlightWizardModal } from './components/HighlightWizardModal';
import { CreateBattleModal } from './components/CreateBattleModal';
import { ProfileDetailsModal } from './components/ProfileDetailsModal';
import { formatCurrency } from './utils/formatters';

export default function App() {
  const [activeTab, setActiveTab] = useState<'sponsored' | 'followers' | 'battles'>('sponsored');
  const [selectedPlatform, setSelectedPlatform] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Data states
  const [sponsoredRanking, setSponsoredRanking] = useState<RankingEntry[]>([]);
  const [mostFollowed, setMostFollowed] = useState<SocialProfile[]>([]);
  const [battles, setBattles] = useState<ChallengeBattle[]>([]);
  const [stats, setStats] = useState<PlatformStats | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [refreshingId, setRefreshingId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modals state
  const [isHighlightModalOpen, setIsHighlightModalOpen] = useState(false);
  const [isCreateBattleModalOpen, setIsCreateBattleModalOpen] = useState(false);
  const [prefilledProfile, setPrefilledProfile] = useState<SocialProfile | null>(null);
  const [profileDetails, setProfileDetails] = useState<SocialProfile | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Load all platform data
  const loadData = useCallback(async () => {
    try {
      const [sponsRes, followRes, batRes, statsRes] = await Promise.all([
        api.getSponsoredRanking(selectedPlatform),
        api.getMostFollowedRanking(selectedPlatform),
        api.getChallenges(),
        api.getStats()
      ]);

      setSponsoredRanking(sponsRes.ranking || []);
      setMostFollowed(followRes.profiles || []);
      setBattles(batRes.battles || []);
      setStats(statsRes || null);
    } catch (err) {
      console.error('Error loading data:', err);
    } finally {
      setIsLoading(false);
    }
  }, [selectedPlatform]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Refresh specific profile metrics
  const handleRefreshMetrics = async (profileId: string) => {
    setRefreshingId(profileId);
    try {
      const res = await api.refreshMetrics(profileId);
      if (res.success) {
        showToast('Métricas oficiais sincronizadas com sucesso!');
        loadData();
      }
    } catch {
      showToast('Não foi possível sincronizar no momento. Limite de requisições excedido.');
    } finally {
      setRefreshingId(null);
    }
  };

  // Open highlight modal for specific profile to boost / outbid
  const handleBoostProfile = (entry: RankingEntry) => {
    setPrefilledProfile(entry.profile);
    setIsHighlightModalOpen(true);
  };

  // Select profile to launch battle
  const handleSelectForBattle = (profileId: string) => {
    const profile = mostFollowed.find(p => p.id === profileId) || sponsoredRanking.find(e => e.profile.id === profileId)?.profile;
    if (profile) {
      setPrefilledProfile(profile);
      setIsCreateBattleModalOpen(true);
    }
  };

  // Filtered lists by client search query if typed
  const filteredSponsored = sponsoredRanking.filter((entry) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      entry.profile.creatorName.toLowerCase().includes(q) ||
      entry.profile.username.toLowerCase().includes(q) ||
      entry.profile.platform.toLowerCase().includes(q)
    );
  });

  const filteredMostFollowed = mostFollowed.filter((profile) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      profile.creatorName.toLowerCase().includes(q) ||
      profile.username.toLowerCase().includes(q) ||
      profile.platform.toLowerCase().includes(q)
    );
  });

  // Calculate maximum followers for ratio bar in popularity tab
  const maxFollowers = mostFollowed.length > 0 ? mostFollowed[0].metrics?.followers || 1 : 1;

  // Extract all distinct profiles for battle selector
  const allAvailableProfiles = mostFollowed;

  return (
    <div className="min-h-screen bg-[#0a0a0b] text-gray-100 flex flex-col font-sans selection:bg-orange-500 selection:text-white">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-xl bg-[#16161a] border border-orange-500 shadow-2xl text-white text-xs font-bold flex items-center gap-3 animate-fade-in">
          <Sparkles className="w-4 h-4 text-orange-500 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Navigation Header */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenHighlightModal={() => {
          setPrefilledProfile(null);
          setIsHighlightModalOpen(true);
        }}
        stats={stats}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Hero & Platform Stats Overview */}
        <StatsOverview
          stats={stats}
          selectedPlatform={selectedPlatform}
          onSelectPlatform={setSelectedPlatform}
          activeTab={activeTab}
        />

        {/* Tab Selection Bar & Search Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#111114] p-2.5 rounded-2xl border border-gray-800">
          {/* Main Visual Tabs */}
          <div className="flex items-center gap-1.5 p-1 bg-[#16161a] rounded-xl border border-gray-800/80 overflow-x-auto">
            <button
              id="main-tab-sponsored"
              onClick={() => setActiveTab('sponsored')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'sponsored'
                  ? 'bg-white text-black shadow-md'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>💰 EM DESTAQUE ({sponsoredRanking.length})</span>
            </button>

            <button
              id="main-tab-followers"
              onClick={() => setActiveTab('followers')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'followers'
                  ? 'bg-white text-black shadow-md'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>👥 MAIS SEGUIDOS ({mostFollowed.length})</span>
            </button>

            <button
              id="main-tab-battles"
              onClick={() => setActiveTab('battles')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'battles'
                  ? 'bg-orange-600 text-white shadow-md'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Swords className="w-3.5 h-3.5" />
              <span>⚔️ DESAFIO SOCIAL ({battles.length})</span>
            </button>
          </div>

          {/* Quick Search */}
          {activeTab !== 'battles' && (
            <div className="relative min-w-[240px]">
              <input
                type="text"
                placeholder="Buscar por criador ou @"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#16161a] border border-gray-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-orange-500"
              />
              <Search className="w-4 h-4 text-gray-500 absolute left-3 top-2.5" />
            </div>
          )}
        </div>

        {/* ---------------------------------------------------- */}
        {/* TAB 1: 💰 EM DESTAQUE (Sponsored Ranking) */}
        {/* ---------------------------------------------------- */}
        {activeTab === 'sponsored' && (
          <div className="space-y-4">
            {/* Explanatory header with rule guarantee */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-800 pb-3">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-white uppercase italic tracking-tight flex items-center gap-2">
                  <Flame className="w-5 h-5 text-orange-500 fill-orange-500" />
                  <span>Painel de Destaques Patrocinados</span>
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  Posições ordenadas rigorosamente pelo <strong>maior valor confirmado de investimento</strong>.
                </p>
              </div>

              <button
                onClick={() => {
                  setPrefilledProfile(null);
                  setIsHighlightModalOpen(true);
                }}
                className="flex items-center gap-2 px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-md shadow-orange-600/20 cursor-pointer self-start sm:self-auto"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Destacar Meu Perfil</span>
              </button>
            </div>

            {isLoading ? (
              <div className="text-center py-20 text-gray-500 font-mono text-xs uppercase tracking-widest">
                Carregando posições oficiais...
              </div>
            ) : filteredSponsored.length === 0 ? (
              <div className="text-center py-16 bg-[#111114] rounded-2xl border border-gray-800 p-8">
                <Sparkles className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                <h3 className="text-base font-bold text-white uppercase tracking-tight">Nenhum perfil encontrado nesta categoria</h3>
                <p className="text-xs text-gray-400 mt-1 mb-4">Seja o primeiro a destacar seu perfil nesta rede!</p>
                <button
                  onClick={() => setIsHighlightModalOpen(true)}
                  className="px-5 py-2 bg-orange-600 hover:bg-orange-500 text-white text-xs font-black uppercase tracking-wider rounded-xl cursor-pointer"
                >
                  Destacar Agora
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredSponsored.map((entry) => (
                  <SponsoredRankingCard
                    key={entry.id}
                    entry={entry}
                    onSelectForBattle={handleSelectForBattle}
                    onBoostProfile={handleBoostProfile}
                    onRefreshMetrics={handleRefreshMetrics}
                    onViewDetails={(p) => setProfileDetails(p)}
                    isRefreshing={refreshingId === entry.profile.id}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ---------------------------------------------------- */}
        {/* TAB 2: 👥 MAIS SEGUIDOS (Followers-only Popularity Ranking) */}
        {/* ---------------------------------------------------- */}
        {activeTab === 'followers' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-800 pb-3">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-white uppercase italic tracking-tight flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-orange-500" />
                  <span>Ranking dos Mais Seguidos</span>
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  Ordenação estritamente pelo número de seguidores públicos obtidos de fontes autorizadas.
                </p>
              </div>
            </div>

            {isLoading ? (
              <div className="text-center py-20 text-gray-500 font-mono text-xs uppercase tracking-widest">
                Carregando métricas de audiência...
              </div>
            ) : filteredMostFollowed.length === 0 ? (
              <div className="text-center py-16 bg-[#111114] rounded-2xl border border-gray-800 p-8">
                <Users className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                <h3 className="text-base font-bold text-white uppercase tracking-tight">Nenhum criador encontrado</h3>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredMostFollowed.map((profile, idx) => (
                  <MostFollowedCard
                    key={profile.id}
                    profile={profile}
                    position={idx + 1}
                    maxFollowers={maxFollowers}
                    onSelectForBattle={handleSelectForBattle}
                    onViewDetails={(p) => setProfileDetails(p)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ---------------------------------------------------- */}
        {/* TAB 3: ⚔️ DESAFIO SOCIAL (Head-to-head 1v1 Battle Arena) */}
        {/* ---------------------------------------------------- */}
        {activeTab === 'battles' && (
          <SocialBattleArena
            battles={battles}
            allProfiles={allAvailableProfiles}
            onRefreshBattles={loadData}
            onOpenCreateBattleModal={() => setIsCreateBattleModalOpen(true)}
            onViewProfileDetails={(p) => setProfileDetails(p)}
          />
        )}
      </main>

      {/* Footer & Compliance Disclaimers */}
      <footer className="border-t border-gray-800 bg-[#0a0a0b] py-8 px-4 sm:px-6 lg:px-8 mt-12 text-gray-400 text-xs">
        <div className="max-w-7xl mx-auto space-y-5">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-orange-600 flex items-center justify-center rotate-45">
                <Flame className="w-4 h-4 text-white -rotate-45 fill-white" />
              </div>
              <span className="text-sm font-black text-white uppercase tracking-tight italic">
                Social<span className="text-orange-500">Battle</span>
              </span>
            </div>

            <div className="flex items-center gap-3 text-[10px] text-gray-500 uppercase font-semibold">
              <span>🔒 APIs Oficiais & Integrações Autorizadas</span>
              <span>•</span>
              <span>Sem Scraping Invasivo</span>
              <span>•</span>
              <span>Posições 100% Auditáveis</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#111114] border border-gray-800 text-[11px] leading-relaxed text-gray-400">
            <strong>Transparência & Conformidade:</strong> O Social Battle disponibiliza espaços publicitários e de destaque patrocinado. As posições na aba <em>EM DESTAQUE</em> refletem exclusivamente os aportes confirmados e não representam endosso formal ou índice de relevância orgânica. Dados de audiência são obtidos através de integrações oficiais com plataformas ou declarados pelos próprios titulares com a devida identificação visual.
          </div>

          <div className="text-center text-gray-600 text-[10px] uppercase tracking-wider">
            © {new Date().getFullYear()} Social Battle / Top Social. Todos os direitos reservados.
          </div>
        </div>
      </footer>

      {/* MODALS */}
      {/* 1. Highlight Wizard Registration & Payment Flow */}
      <HighlightWizardModal
        isOpen={isHighlightModalOpen}
        onClose={() => {
          setIsHighlightModalOpen(false);
          setPrefilledProfile(null);
        }}
        onSuccess={() => {
          loadData();
          showToast('🎉 Destaque ativado com sucesso!');
        }}
        currentTopBids={sponsoredRanking}
        prefilledProfile={prefilledProfile}
      />

      {/* 2. Create 1v1 Battle Modal */}
      <CreateBattleModal
        isOpen={isCreateBattleModalOpen}
        onClose={() => {
          setIsCreateBattleModalOpen(false);
          setPrefilledProfile(null);
        }}
        onSuccess={() => {
          loadData();
          setActiveTab('battles');
          showToast('⚔️ Novo Desafio Social publicado!');
        }}
        profiles={allAvailableProfiles}
        preselectedProfileA={prefilledProfile}
      />

      {/* 3. Deep-Dive Profile Details Modal */}
      <ProfileDetailsModal
        isOpen={!!profileDetails}
        profile={profileDetails}
        onClose={() => setProfileDetails(null)}
        onHighlightProfile={(p) => {
          setPrefilledProfile(p);
          setIsHighlightModalOpen(true);
        }}
        onBattleProfile={(pId) => {
          handleSelectForBattle(pId);
        }}
      />
    </div>
  );
}
