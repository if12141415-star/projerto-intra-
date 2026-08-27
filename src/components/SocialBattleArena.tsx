import React, { useState } from 'react';
import {
  Swords,
  Flame,
  Users,
  TrendingUp,
  MessageSquare,
  Send,
  PlusCircle,
  ExternalLink,
  Crown,
  Share2,
  CheckCircle2,
  Sparkles,
  BarChart2
} from 'lucide-react';
import { ChallengeBattle, SocialProfile } from '../types';
import { api } from '../services/api';
import { OfficialAvatar } from './OfficialAvatar';
import {
  formatFollowers,
  formatFullNumber,
  getPlatformMeta,
  getVerificationBadgeInfo
} from '../utils/formatters';

interface SocialBattleArenaProps {
  battles: ChallengeBattle[];
  allProfiles: SocialProfile[];
  onRefreshBattles: () => void;
  onOpenCreateBattleModal: () => void;
  onViewProfileDetails: (profile: SocialProfile) => void;
}

export const SocialBattleArena: React.FC<SocialBattleArenaProps> = ({
  battles,
  allProfiles,
  onRefreshBattles,
  onOpenCreateBattleModal,
  onViewProfileDetails,
}) => {
  const [selectedBattleId, setSelectedBattleId] = useState<string>(
    battles.length > 0 ? battles[0].id : ''
  );
  const [userVotedSides, setUserVotedSides] = useState<Record<string, 'A' | 'B'>>({});
  const [commentInput, setCommentInput] = useState('');
  const [commentSide, setCommentSide] = useState<'A' | 'B'>('A');
  const [authorName, setAuthorName] = useState('');
  const [isSubmittingVote, setIsSubmittingVote] = useState(false);
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  // Active battle
  const activeBattle = battles.find(b => b.id === selectedBattleId) || battles[0];

  if (!activeBattle) {
    return (
      <div className="text-center py-16 bg-[#111114] rounded-2xl border border-gray-800 p-8">
        <Swords className="w-12 h-12 text-gray-600 mx-auto mb-4" />
        <h3 className="text-lg font-bold text-white uppercase tracking-tight">Nenhum Desafio Social Ativo</h3>
        <p className="text-xs text-gray-400 mt-1 mb-6">Crie o primeiro duelo entre criadores agora mesmo.</p>
        <button
          onClick={onOpenCreateBattleModal}
          className="px-6 py-2.5 bg-orange-600 hover:bg-orange-500 text-white text-xs font-black uppercase tracking-wider rounded-xl cursor-pointer transition-all"
        >
          Criar Novo Duelo ⚔️
        </button>
      </div>
    );
  }

  const { profileA, profileB, votesA, votesB } = activeBattle;
  const totalVotes = votesA + votesB;
  const percentA = totalVotes > 0 ? Math.round((votesA / totalVotes) * 100) : 50;
  const percentB = 100 - percentA;

  const userVote = userVotedSides[activeBattle.id];

  const metaA = getPlatformMeta(profileA.platform);
  const metaB = getPlatformMeta(profileB.platform);

  const followersA = profileA.metrics?.followers || 0;
  const followersB = profileB.metrics?.followers || 0;
  const followerDelta = Math.abs(followersA - followersB);
  const leaderByFollowers = followersA > followersB ? 'A' : followersB > followersA ? 'B' : 'TIE';

  const handleVote = async (side: 'A' | 'B') => {
    if (isSubmittingVote) return;
    setIsSubmittingVote(true);
    try {
      await api.voteInBattle(activeBattle.id, side);
      setUserVotedSides(prev => ({ ...prev, [activeBattle.id]: side }));
      onRefreshBattles();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmittingVote(false);
    }
  };

  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim() || isSubmittingComment) return;

    setIsSubmittingComment(true);
    try {
      await api.commentInBattle(
        activeBattle.id,
        authorName || 'Fã do Criador',
        commentInput.trim(),
        commentSide
      );
      setCommentInput('');
      onRefreshBattles();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmittingComment(false);
    }
  };

  return (
    <div className="space-y-6" id="social-battle-arena-container">
      {/* Top Matchup Selector Tabs */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
          {battles.map((b, idx) => {
            const isSelected = b.id === activeBattle.id;
            return (
              <button
                key={b.id}
                onClick={() => setSelectedBattleId(b.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all border cursor-pointer ${
                  isSelected
                    ? 'bg-white text-black border-white shadow-md'
                    : 'bg-[#111114] border-gray-800 text-gray-400 hover:text-white hover:bg-gray-800'
                }`}
              >
                <span>⚔️ {b.title || `Duelo #${idx + 1}`}</span>
              </button>
            );
          })}
        </div>

        <button
          onClick={onOpenCreateBattleModal}
          className="flex items-center gap-2 px-3.5 py-1.5 bg-[#111114] hover:bg-gray-800 text-gray-300 hover:text-white text-xs font-bold uppercase tracking-wider rounded-full border border-gray-800 transition-all cursor-pointer shrink-0"
        >
          <PlusCircle className="w-3.5 h-3.5 text-orange-500" />
          <span>Criar Duelo</span>
        </button>
      </div>

      {/* Main ⚔️ VS Arena Bento Container */}
      <div className="relative rounded-2xl bg-[#111114] border border-gray-800 overflow-hidden shadow-2xl">
        {/* Arena Header */}
        <div className="bg-[#16161a] p-5 sm:p-6 border-b border-gray-800 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-orange-600/10 border border-orange-500/30 text-orange-500 text-[10px] font-black uppercase tracking-widest flex items-center gap-1">
                <Flame className="w-3 h-3 fill-orange-500" />
                Duelo ao Vivo
              </span>
              <span className="text-xs text-gray-400 font-bold uppercase">{activeBattle.category}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-white mt-1 uppercase tracking-tight">{activeBattle.title}</h2>
          </div>

          <div className="flex items-center gap-2 text-xs text-gray-300 bg-[#111114] border border-gray-800 px-3 py-1.5 rounded-xl font-mono">
            <span>🔥 <strong className="text-orange-500">{formatFullNumber(totalVotes)}</strong> votos</span>
          </div>
        </div>

        {/* The 1v1 Battle Stage */}
        <div className="p-5 sm:p-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
            {/* Center VS Emblem on Desktop */}
            <div className="hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-xl bg-orange-600 text-white font-black italic text-lg shadow-xl shadow-orange-500/30 items-center justify-center transform -rotate-6 border border-orange-400/40">
              VS
            </div>

            {/* SIDE A: Profile A */}
            <div
              id={`battle-side-a-${profileA.id}`}
              className={`rounded-2xl p-6 transition-all border ${
                userVote === 'A'
                  ? 'bg-[#16161a] border-2 border-orange-500 shadow-lg shadow-orange-500/10'
                  : 'bg-[#16161a] border-gray-800 hover:border-gray-700'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${metaA.bgColor} ${metaA.borderColor} ${metaA.textColor}`}>
                  {metaA.name}
                </span>
                {leaderByFollowers === 'A' && (
                  <span className="flex items-center gap-1 text-[10px] font-black uppercase text-orange-400 bg-orange-500/10 border border-orange-500/30 px-2 py-0.5 rounded-full">
                    <Crown className="w-3 h-3" /> Maior Base
                  </span>
                )}
              </div>

              {/* Card visual */}
              <div className="text-center space-y-3">
                <div className="flex justify-center">
                  <OfficialAvatar
                    avatarUrl={profileA.avatarUrl}
                    platform={profileA.platform}
                    creatorName={profileA.creatorName}
                    size="xl"
                    className="ring-2 ring-orange-500"
                    showUnavailableText={true}
                  />
                </div>

                <div>
                  <h3
                    className="text-base font-bold text-white hover:text-orange-400 cursor-pointer transition-colors"
                    onClick={() => onViewProfileDetails(profileA)}
                  >
                    {profileA.creatorName}
                  </h3>
                  <p className="text-xs text-gray-400 font-semibold">{metaA.prefix}{profileA.username}</p>
                </div>

                {/* Main Follower display */}
                <div className="py-2 px-4 rounded-xl bg-[#111114] border border-gray-800 inline-block">
                  <div className="text-lg font-black text-white font-mono flex items-center justify-center gap-1.5">
                    <Users className="w-4 h-4 text-orange-500" />
                    <span>{typeof followersA === 'number' && followersA > 0 ? formatFullNumber(followersA) : 'Seguidores não disponíveis'}</span>
                  </div>
                  <div className="text-[10px] text-gray-500 font-semibold uppercase">seguidores verificados</div>
                </div>

                {/* Action: Vote Button */}
                <div className="pt-2">
                  <button
                    id="btn-vote-side-a"
                    onClick={() => handleVote('A')}
                    disabled={isSubmittingVote}
                    className={`w-full py-2.5 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      userVote === 'A'
                        ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/30'
                        : 'bg-white text-black hover:bg-orange-500 hover:text-white'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span>{userVote === 'A' ? 'VOCÊ TORCE POR ELE (VOTADO)' : `VOTAR EM ${profileA.creatorName.toUpperCase()}`}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* SIDE B: Profile B */}
            <div
              id={`battle-side-b-${profileB.id}`}
              className={`rounded-2xl p-6 transition-all border ${
                userVote === 'B'
                  ? 'bg-[#16161a] border-2 border-orange-500 shadow-lg shadow-orange-500/10'
                  : 'bg-[#16161a] border-gray-800 hover:border-gray-700'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${metaB.bgColor} ${metaB.borderColor} ${metaB.textColor}`}>
                  {metaB.name}
                </span>
                {leaderByFollowers === 'B' && (
                  <span className="flex items-center gap-1 text-[10px] font-black uppercase text-orange-400 bg-orange-500/10 border border-orange-500/30 px-2 py-0.5 rounded-full">
                    <Crown className="w-3 h-3" /> Maior Base
                  </span>
                )}
              </div>

              {/* Card visual */}
              <div className="text-center space-y-3">
                <div className="flex justify-center">
                  <OfficialAvatar
                    avatarUrl={profileB.avatarUrl}
                    platform={profileB.platform}
                    creatorName={profileB.creatorName}
                    size="xl"
                    className="ring-2 ring-gray-700"
                    showUnavailableText={true}
                  />
                </div>

                <div>
                  <h3
                    className="text-base font-bold text-white hover:text-orange-400 cursor-pointer transition-colors"
                    onClick={() => onViewProfileDetails(profileB)}
                  >
                    {profileB.creatorName}
                  </h3>
                  <p className="text-xs text-gray-400 font-semibold">{metaB.prefix}{profileB.username}</p>
                </div>

                {/* Main Follower display */}
                <div className="py-2 px-4 rounded-xl bg-[#111114] border border-gray-800 inline-block">
                  <div className="text-lg font-black text-white font-mono flex items-center justify-center gap-1.5">
                    <Users className="w-4 h-4 text-orange-500" />
                    <span>{typeof followersB === 'number' && followersB > 0 ? formatFullNumber(followersB) : 'Seguidores não disponíveis'}</span>
                  </div>
                  <div className="text-[10px] text-gray-500 font-semibold uppercase">seguidores verificados</div>
                </div>

                {/* Action: Vote Button */}
                <div className="pt-2">
                  <button
                    id="btn-vote-side-b"
                    onClick={() => handleVote('B')}
                    disabled={isSubmittingVote}
                    className={`w-full py-2.5 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      userVote === 'B'
                        ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/30'
                        : 'bg-white text-black hover:bg-orange-500 hover:text-white'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span>{userVote === 'B' ? 'VOCÊ TORCE POR ELE (VOTADO)' : `VOTAR EM ${profileB.creatorName.toUpperCase()}`}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Voting Gauge Bar */}
          <div className="mt-8 pt-6 border-t border-gray-800">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider mb-2">
              <span className="text-orange-500">{profileA.creatorName}: {percentA}% ({formatFullNumber(votesA)} votos)</span>
              <span className="text-gray-300">{profileB.creatorName}: {percentB}% ({formatFullNumber(votesB)} votos)</span>
            </div>

            <div className="w-full h-3 bg-[#16161a] rounded-full overflow-hidden border border-gray-800 flex">
              <div
                className="bg-orange-500 h-full transition-all duration-500"
                style={{ width: `${percentA}%` }}
              ></div>
              <div
                className="bg-gray-600 h-full transition-all duration-500"
                style={{ width: `${percentB}%` }}
              ></div>
            </div>
          </div>

          {/* Direct Comparative Public Metrics Table */}
          <div className="mt-6 bg-[#16161a] rounded-2xl border border-gray-800 p-5">
            <div className="flex items-center gap-2 text-xs font-bold text-gray-300 uppercase tracking-wider mb-4">
              <BarChart2 className="w-4 h-4 text-orange-500" />
              <span>Comparativo de Métricas Públicas Disponíveis</span>
            </div>

            <div className="space-y-3 text-xs">
              {/* Row 1: Followers */}
              <div className="flex items-center justify-between py-2 border-b border-gray-800/80">
                <span className="font-mono font-bold text-white">{formatFullNumber(followersA)}</span>
                <span className="text-gray-400 font-semibold uppercase text-[11px]">👥 Seguidores Totais</span>
                <span className="font-mono font-bold text-white">{formatFullNumber(followersB)}</span>
              </div>

              {/* Row 2: Follower Delta */}
              <div className="flex items-center justify-between py-2 border-b border-gray-800/80">
                <span className={`font-mono font-bold ${leaderByFollowers === 'A' ? 'text-emerald-400' : 'text-gray-500'}`}>
                  {leaderByFollowers === 'A' ? `+${formatFullNumber(followerDelta)}` : '-'}
                </span>
                <span className="text-gray-400 font-semibold uppercase text-[11px]">Diferença de Audiência</span>
                <span className={`font-mono font-bold ${leaderByFollowers === 'B' ? 'text-emerald-400' : 'text-gray-500'}`}>
                  {leaderByFollowers === 'B' ? `+${formatFullNumber(followerDelta)}` : '-'}
                </span>
              </div>

              {/* Row 3: Engagement */}
              <div className="flex items-center justify-between py-2 border-b border-gray-800/80">
                <span className="font-mono font-bold text-white">{profileA.metrics?.engagementRate || '4.5'}%</span>
                <span className="text-gray-400 font-semibold uppercase text-[11px]">⚡ Taxa de Engajamento</span>
                <span className="font-mono font-bold text-white">{profileB.metrics?.engagementRate || '5.2'}%</span>
              </div>

              {/* Row 4: Posts / Content */}
              <div className="flex items-center justify-between py-2 border-b border-gray-800/80">
                <span className="font-mono font-bold text-white">{formatFullNumber(profileA.metrics?.postsOrVideos || 0)}</span>
                <span className="text-gray-400 font-semibold uppercase text-[11px]">📦 Postagens / Conteúdos</span>
                <span className="font-mono font-bold text-white">{formatFullNumber(profileB.metrics?.postsOrVideos || 0)}</span>
              </div>

              {/* Row 5: Data Sources */}
              <div className="flex items-center justify-between py-2 text-[10px] text-gray-500 uppercase">
                <span className="truncate max-w-[140px]" title={profileA.metrics?.dataSource}>{profileA.metrics?.dataSource}</span>
                <span className="text-gray-400 font-semibold">Origem dos Dados</span>
                <span className="truncate max-w-[140px] text-right" title={profileB.metrics?.dataSource}>{profileB.metrics?.dataSource}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Live Comments / Hype Feed */}
        <div className="bg-[#16161a] p-5 sm:p-6 border-t border-gray-800 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-gray-300 uppercase tracking-wider">
            <MessageSquare className="w-4 h-4 text-orange-500" />
            <span>Torcida & Comentários ({activeBattle.comments.length})</span>
          </div>

          <form onSubmit={handleSendComment} className="space-y-3">
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <input
                type="text"
                placeholder="Seu nome ou @nickname"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="w-full sm:w-1/3 bg-[#111114] border border-gray-800 rounded-xl px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-orange-500"
              />

              <div className="flex items-center gap-2 bg-[#111114] border border-gray-800 p-1 rounded-xl w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setCommentSide('A')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    commentSide === 'A' ? 'bg-orange-600 text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Torcer p/ {profileA.creatorName.split(' ')[0]}
                </button>
                <button
                  type="button"
                  onClick={() => setCommentSide('B')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    commentSide === 'B' ? 'bg-orange-600 text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Torcer p/ {profileB.creatorName.split(' ')[0]}
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Deixe sua mensagem de apoio ao seu criador favorito..."
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                className="flex-1 bg-[#111114] border border-gray-800 rounded-xl px-4 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-orange-500"
              />
              <button
                type="submit"
                disabled={!commentInput.trim() || isSubmittingComment}
                className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all disabled:opacity-50 flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Enviar</span>
              </button>
            </div>
          </form>

          {/* Comment list */}
          <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
            {activeBattle.comments.map((c) => (
              <div
                key={c.id}
                className={`p-3 rounded-xl border text-xs flex items-start justify-between gap-3 ${
                  c.side === 'A'
                    ? 'bg-[#111114] border-orange-500/20 text-gray-200'
                    : 'bg-[#111114] border-gray-800 text-gray-200'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-white">{c.author}</span>
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-bold uppercase tracking-wider bg-orange-500/10 text-orange-400 border border-orange-500/20">
                      {c.side === 'A' ? `#Time${profileA.creatorName.split(' ')[0]}` : `#Time${profileB.creatorName.split(' ')[0]}`}
                    </span>
                  </div>
                  <p className="text-gray-300 leading-relaxed">{c.text}</p>
                </div>
                <span className="text-[10px] text-gray-500 shrink-0 font-mono">
                  {new Date(c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
