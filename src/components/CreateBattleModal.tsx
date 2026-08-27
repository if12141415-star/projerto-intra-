import React, { useState } from 'react';
import { X, Swords, Plus, Check } from 'lucide-react';
import { SocialProfile } from '../types';
import { api } from '../services/api';
import { OfficialAvatar } from './OfficialAvatar';
import { getPlatformMeta, formatFollowers } from '../utils/formatters';

interface CreateBattleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  profiles: SocialProfile[];
  preselectedProfileA?: SocialProfile | null;
}

export const CreateBattleModal: React.FC<CreateBattleModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  profiles,
  preselectedProfileA = null,
}) => {
  const [profileAId, setProfileAId] = useState<string>(
    preselectedProfileA ? preselectedProfileA.id : (profiles[0]?.id || '')
  );
  const [profileBId, setProfileBId] = useState<string>(
    profiles.length > 1 ? profiles[1]?.id : ''
  );
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Duelo da Comunidade');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileAId || !profileBId) {
      setErrorMsg('Selecione dois criadores diferentes.');
      return;
    }
    if (profileAId === profileBId) {
      setErrorMsg('Você precisa escolher dois perfis distintos para batalhar.');
      return;
    }

    setIsLoading(true);
    setErrorMsg('');

    try {
      await api.createChallenge(profileAId, profileBId, title, category);
      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Erro ao criar desafio.');
    } finally {
      setIsLoading(false);
    }
  };

  const pA = profiles.find(p => p.id === profileAId);
  const pB = profiles.find(p => p.id === profileBId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="relative w-full max-w-lg bg-[#111114] border border-gray-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 bg-[#16161a] border-b border-gray-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-orange-600 flex items-center justify-center shadow-md">
              <Swords className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-black text-white uppercase italic tracking-tight">Criar Novo Desafio Social</h2>
              <p className="text-xs text-gray-400">Monte um duelo 1v1 entre dois criadores</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-950/30 border border-red-800/60 text-red-300 text-xs">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">
              Título do Duelo (Opcional)
            </label>
            <input
              type="text"
              placeholder="Ex: Duelo de Gigantes: YouTube vs Twitch"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-[#16161a] border border-gray-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">
              Categoria
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-[#16161a] border border-gray-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-orange-500"
            >
              <option value="Duelo da Comunidade">Duelo da Comunidade</option>
              <option value="Super Destaque">Super Destaque</option>
              <option value="Música & Shows">Música & Shows</option>
              <option value="Games & Esports">Games & Esports</option>
              <option value="Tecnologia & Dev">Tecnologia & Dev</option>
              <option value="Lifestyle & Negócios">Lifestyle & Negócios</option>
            </select>
          </div>

          {/* Select Profiles */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-orange-400 uppercase tracking-wider mb-1.5">
                Lado A (Desafiante 1)
              </label>
              <select
                value={profileAId}
                onChange={(e) => setProfileAId(e.target.value)}
                className="w-full bg-[#16161a] border border-gray-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-orange-500"
              >
                {profiles.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.creatorName} ({p.platform.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                Lado B (Desafiante 2)
              </label>
              <select
                value={profileBId}
                onChange={(e) => setProfileBId(e.target.value)}
                className="w-full bg-[#16161a] border border-gray-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-orange-500"
              >
                {profiles.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.creatorName} ({p.platform.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Mini preview */}
          {pA && pB && (
            <div className="p-3 bg-[#0a0a0b] rounded-xl border border-gray-800 flex items-center justify-between text-xs font-mono">
              <div className="flex items-center gap-2">
                <OfficialAvatar avatarUrl={pA.avatarUrl} platform={pA.platform} creatorName={pA.creatorName} size="xs" />
                <span className="text-white font-bold">{pA.creatorName}</span>
              </div>
              <span className="text-orange-500 font-black">VS</span>
              <div className="flex items-center gap-2">
                <span className="text-white font-bold">{pB.creatorName}</span>
                <OfficialAvatar avatarUrl={pB.avatarUrl} platform={pB.platform} creatorName={pB.creatorName} size="xs" />
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 bg-[#16161a] hover:bg-gray-800 border border-gray-800 text-gray-300 text-xs font-bold uppercase tracking-wider rounded-xl cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isLoading || !profileAId || !profileBId || profileAId === profileBId}
              className="flex-2 py-2.5 bg-orange-600 hover:bg-orange-500 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-md shadow-orange-600/20 disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? 'Criando...' : 'LANÇAR DESAFIO ⚔️'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
