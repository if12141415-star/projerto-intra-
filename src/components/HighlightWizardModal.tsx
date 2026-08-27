import React, { useState, useEffect } from 'react';
import {
  X,
  Search,
  CheckCircle2,
  ShieldCheck,
  Flame,
  QrCode,
  Copy,
  Check,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  Users,
  Sparkles,
  Award,
  Link as LinkIcon,
  Clock,
  ExternalLink
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Platform, SocialProfile, RankingEntry } from '../types';
import { api } from '../services/api';
import { OfficialAvatar } from './OfficialAvatar';
import {
  formatCurrency,
  formatFollowers,
  formatFullNumber,
  getPlatformMeta,
  getVerificationBadgeInfo
} from '../utils/formatters';

interface HighlightWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newRankingEntry?: any) => void;
  currentTopBids?: RankingEntry[];
  prefilledProfile?: SocialProfile | null;
}

type Step = 'search' | 'result' | 'confirm' | 'declaration' | 'amount' | 'checkout' | 'success';

export const HighlightWizardModal: React.FC<HighlightWizardModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  currentTopBids = [],
  prefilledProfile = null,
}) => {
  const [step, setStep] = useState<Step>('search');
  const [urlInput, setUrlInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Inspected profile state
  const [profile, setProfile] = useState<SocialProfile | null>(null);

  // Declaration state
  const [declarationAccepted, setDeclarationAccepted] = useState(false);

  // Payment configuration
  const [selectedAmount, setSelectedAmount] = useState<number>(100);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'pix' | 'credit_card'>('pix');
  const [createdOrder, setCreatedOrder] = useState<any>(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [copiedPix, setCopiedPix] = useState(false);
  const [confirmedPosition, setConfirmedPosition] = useState<number | null>(null);

  // Initialize or reset when modal opens/changes
  useEffect(() => {
    if (isOpen) {
      if (prefilledProfile) {
        setProfile(prefilledProfile);
        setStep('amount');
      } else {
        setStep('search');
        setUrlInput('');
        setProfile(null);
        setDeclarationAccepted(false);
        setErrorMsg('');
        setCreatedOrder(null);
      }
    }
  }, [isOpen, prefilledProfile]);

  if (!isOpen) return null;

  const currentAmount = customAmount ? parseFloat(customAmount) || 0 : selectedAmount;

  // Calculate projected rank position
  const calculateProjectedRank = (amount: number): number => {
    if (!currentTopBids || currentTopBids.length === 0) return 1;
    let rank = 1;
    for (const entry of currentTopBids) {
      if (amount > entry.paidAmount) {
        return rank;
      }
      rank++;
    }
    return rank;
  };

  const projectedRank = calculateProjectedRank(currentAmount);

  // Step 1: Inspect Profile via URL link
  const handleInspectUrl = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanUrl = urlInput.trim();
    if (!cleanUrl) {
      setErrorMsg('Cole o link completo do seu perfil para continuar.');
      return;
    }

    setIsLoading(true);
    setErrorMsg('');

    try {
      const res = await api.inspectProfile(cleanUrl);
      if (res && res.found && res.profile) {
        setProfile(res.profile);
        setStep('result');
      } else {
        setErrorMsg('❌ Perfil não encontrado');
      }
    } catch (err: any) {
      const msg = err.message || '';
      if (msg.includes('ainda não possui integração') || msg.includes('integração disponível') || msg.includes('integração autorizada')) {
        setErrorMsg('Esta rede social ainda não possui integração disponível.');
      } else if (msg.includes('não encontrado') || msg.includes('404')) {
        setErrorMsg('❌ Perfil não encontrado');
      } else {
        setErrorMsg(msg.startsWith('⚠️') || msg.startsWith('❌') ? msg : '⚠️ Não foi possível obter os dados públicos deste perfil.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Step 3: Accept Declaration and register
  const handleConfirmDeclaration = async () => {
    if (!declarationAccepted) {
      setErrorMsg('Você precisa confirmar a declaração de titularidade ou autorização formal.');
      return;
    }
    if (!profile) return;

    setIsLoading(true);
    setErrorMsg('');

    try {
      const res = await api.registerProfile(profile, true);
      setProfile(res.profile);
      setStep('amount');
    } catch (err: any) {
      setErrorMsg(err.message || 'Erro ao registrar perfil.');
    } finally {
      setIsLoading(false);
    }
  };

  // Step 4: Proceed to Checkout
  const handleProceedToPayment = async () => {
    if (currentAmount < 10) {
      setErrorMsg('O valor mínimo para destaque é de R$ 10,00.');
      return;
    }
    if (!profile) return;

    setIsLoading(true);
    setErrorMsg('');

    try {
      const res = await api.createPayment(profile.id, currentAmount, paymentMethod);
      setCreatedOrder(res.order);
      setStep('checkout');
    } catch (err: any) {
      setErrorMsg(err.message || 'Erro ao criar ordem de pagamento.');
    } finally {
      setIsLoading(false);
    }
  };

  // Step 5: Simulate payment confirmation (Instant Webhook simulator)
  const handleConfirmPayment = async () => {
    if (!createdOrder) return;
    setIsProcessingPayment(true);
    setErrorMsg('');

    try {
      const res = await api.confirmPayment(createdOrder.id);
      if (res.success) {
        setConfirmedPosition(res.currentPosition);
        setStep('success');

        // Confetti celebration
        try {
          confetti({
            particleCount: 120,
            spread: 80,
            origin: { y: 0.6 },
            colors: ['#f97316', '#ef4444', '#eab308', '#38bdf8']
          });
        } catch {
          // ignore
        }

        onSuccess(res);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Erro ao confirmar pagamento.');
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const copyPixToClipboard = () => {
    if (createdOrder?.pixCode) {
      navigator.clipboard.writeText(createdOrder.pixCode);
      setCopiedPix(true);
      setTimeout(() => setCopiedPix(false), 3000);
    }
  };

  const platformMeta = profile ? getPlatformMeta(profile.platform) : null;
  const badgeInfo = profile ? getVerificationBadgeInfo(profile.verificationStatus) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div
        id="highlight-wizard-modal"
        className="relative w-full max-w-xl bg-[#111114] border border-gray-800 rounded-2xl shadow-2xl overflow-hidden my-8"
      >
        {/* Header */}
        <div className="p-5 bg-[#16161a] border-b border-gray-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-orange-600 flex items-center justify-center shadow-md">
              <Flame className="w-5 h-5 text-white fill-white" />
            </div>
            <div>
              <h2 className="text-base font-black text-white uppercase italic tracking-tight">Destacar Perfil no Ranking</h2>
              <p className="text-xs text-gray-400">Insira o link oficial para buscar dados reais e garantir sua posição</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800 transition-colors cursor-pointer"
            id="btn-close-modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Wizard Step Progress */}
        <div className="px-6 pt-3.5 pb-2 bg-[#0a0a0b] border-b border-gray-800/80 flex items-center justify-between text-xs font-semibold uppercase tracking-wider">
          <div className={`flex items-center gap-1.5 ${step === 'search' ? 'text-orange-500 font-bold' : 'text-gray-500'}`}>
            <span className="w-5 h-5 rounded-full bg-[#16161a] border border-gray-800 flex items-center justify-center text-[10px]">1</span>
            <span>Link</span>
          </div>
          <div className="text-gray-700">→</div>
          <div className={`flex items-center gap-1.5 ${step === 'result' || step === 'confirm' ? 'text-orange-500 font-bold' : 'text-gray-500'}`}>
            <span className="w-5 h-5 rounded-full bg-[#16161a] border border-gray-800 flex items-center justify-center text-[10px]">2</span>
            <span>Dados Reais</span>
          </div>
          <div className="text-gray-700">→</div>
          <div className={`flex items-center gap-1.5 ${step === 'amount' ? 'text-orange-500 font-bold' : 'text-gray-500'}`}>
            <span className="w-5 h-5 rounded-full bg-[#16161a] border border-gray-800 flex items-center justify-center text-[10px]">3</span>
            <span>Valor</span>
          </div>
          <div className="text-gray-700">→</div>
          <div className={`flex items-center gap-1.5 ${step === 'checkout' || step === 'success' ? 'text-orange-500 font-bold' : 'text-gray-500'}`}>
            <span className="w-5 h-5 rounded-full bg-[#16161a] border border-gray-800 flex items-center justify-center text-[10px]">4</span>
            <span>Ativação</span>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {errorMsg && (
            <div className="mb-4 p-3.5 rounded-xl bg-red-950/40 border border-red-800/80 text-red-200 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <span className="font-bold">{errorMsg}</span>
                <p className="text-[11px] text-red-300/80">
                  Verifique se o link está correto, público e acessível. Nunca geramos dados artificiais.
                </p>
              </div>
            </div>
          )}

          {/* STEP 1: Search by Link only */}
          {step === 'search' && (
            <form onSubmit={handleInspectUrl} className="space-y-5">
              <div className="space-y-2">
                <label
                  htmlFor="input-profile-link"
                  className="flex items-center gap-2 text-xs font-black text-white uppercase tracking-wider"
                >
                  <LinkIcon className="w-4 h-4 text-orange-500" />
                  <span>Cole o link do seu perfil</span>
                </label>

                <div className="relative">
                  <input
                    type="url"
                    id="input-profile-link"
                    placeholder="https://www.instagram.com/usuario"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    className="w-full bg-[#16161a] border border-gray-800 rounded-xl px-4 py-3.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 font-mono tracking-tight"
                    autoFocus
                    required
                  />
                </div>

                <div className="pt-1 flex flex-wrap gap-2 text-[11px] text-gray-500">
                  <span className="font-semibold text-gray-400">Exemplos suportados:</span>
                  <span className="bg-[#16161a] px-2 py-0.5 rounded border border-gray-800 text-gray-400 font-mono">
                    https://www.instagram.com/usuario
                  </span>
                  <span className="bg-[#16161a] px-2 py-0.5 rounded border border-gray-800 text-gray-400 font-mono">
                    https://www.tiktok.com/@usuario
                  </span>
                  <span className="bg-[#16161a] px-2 py-0.5 rounded border border-gray-800 text-gray-400 font-mono">
                    https://www.youtube.com/@canal
                  </span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  id="btn-buscar-perfil"
                  disabled={isLoading || !urlInput.trim()}
                  className="w-full py-3.5 px-4 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-md shadow-orange-600/20 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <span className="animate-spin">⏳</span>
                      Buscando dados reais do perfil...
                    </span>
                  ) : (
                    <>
                      <Search className="w-4 h-4" />
                      <span>BUSCAR PERFIL</span>
                    </>
                  )}
                </button>
              </div>

              <div className="p-3 bg-[#0a0a0b] rounded-xl border border-gray-800/80 text-[11px] text-gray-400 space-y-1">
                <div className="font-bold text-gray-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-orange-500" />
                  <span>Conformidade Estrita de Dados Reais</span>
                </div>
                <p>
                  A plataforma detecta automaticamente a rede social e consulta somente dados públicos ou APIs oficiais. Não criamos avatares falsos ou métricas simuladas por IA.
                </p>
              </div>
            </form>
          )}

          {/* STEP 2: RESULT CARD (Exact Requested Result Box) */}
          {step === 'result' && profile && platformMeta && (
            <div className="space-y-5">
              {/* Card visual conforming to prompt layout */}
              <div className="p-6 bg-[#0a0a0b] border-2 border-emerald-500/30 rounded-2xl space-y-4 text-center shadow-xl">
                {/* Found and Platform Badges */}
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <span className="px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-emerald-950/80 border border-emerald-500 text-emerald-400 shadow-sm flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>✓ Perfil encontrado</span>
                  </span>
                  <span className="px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider border bg-[#16161a] border-gray-800 text-orange-400 shadow-sm flex items-center gap-1.5">
                    <span>📱</span>
                    <span>{platformMeta.name.toUpperCase()}</span>
                  </span>
                </div>

                {/* [ FOTO ORIGINAL ] - strictly no AI */}
                <div className="flex justify-center pt-1">
                  <OfficialAvatar
                    avatarUrl={profile.avatarUrl}
                    platform={profile.platform}
                    creatorName={profile.creatorName}
                    size="xl"
                    showUnavailableText={true}
                    className="ring-2 ring-emerald-500/40"
                  />
                </div>

                {/* Real Name & @username_real */}
                <div className="space-y-0.5">
                  <h3 className="text-lg font-black text-white uppercase tracking-tight">
                    {profile.creatorName}
                  </h3>
                  <p className="text-xs font-bold text-orange-400 font-mono">
                    {platformMeta.prefix}{profile.username}
                  </p>
                  {profile.profileUrl && (
                    <a
                      href={profile.profileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[10px] text-gray-400 hover:text-orange-400 transition-colors mt-1 font-mono"
                    >
                      <span className="truncate max-w-[280px]">{profile.profileUrl}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  )}
                </div>

                {/* 👥 Seguidores: valor real */}
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#16161a] border border-gray-800 shadow-inner">
                  <Users className="w-4 h-4 text-orange-500" />
                  <span className="text-xs font-black text-white font-mono">
                    {typeof profile.metrics?.followers === 'number' && profile.metrics.followers !== null
                      ? `👥 Seguidores: ${formatFullNumber(profile.metrics.followers)}`
                      : 'Seguidores não disponíveis para consulta nesta plataforma.'}
                  </span>
                </div>

                {/* Última atualização: data */}
                <div className="text-[11px] text-gray-400 flex items-center justify-center gap-1.5 pt-1">
                  <Clock className="w-3.5 h-3.5 text-gray-500" />
                  <span>
                    Última atualização:{' '}
                    <strong className="text-gray-300 font-mono">
                      {profile.verifiedAt
                        ? new Date(profile.verifiedAt).toLocaleString('pt-BR')
                        : new Date().toLocaleDateString('pt-BR')}
                    </strong>
                  </span>
                </div>

                <div className="text-[10px] text-gray-500">
                  Fonte dos dados: <span className="text-gray-400">{profile.metrics?.dataSource || profile.dataSource || 'API Oficial'}</span>
                </div>
              </div>

              {/* Navigation Action Buttons */}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setProfile(null);
                    setStep('search');
                  }}
                  className="flex-1 py-3 px-4 bg-[#16161a] hover:bg-gray-800 border border-gray-800 text-gray-300 text-xs font-bold uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>← VOLTAR</span>
                </button>

                <button
                  type="button"
                  id="btn-confirmar-este-perfil"
                  onClick={() => setStep('confirm')}
                  className="flex-2 py-3 px-4 bg-orange-600 hover:bg-orange-500 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-md shadow-orange-600/25 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>CONFIRMAR ESTE PERFIL</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Confirmation Screen Before Payment */}
          {step === 'confirm' && profile && platformMeta && (
            <div className="space-y-5">
              <div className="text-center space-y-1.5">
                <div className="w-12 h-12 rounded-2xl bg-orange-600/20 border border-orange-500/40 text-orange-400 mx-auto flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className="text-base font-black text-white uppercase tracking-tight">
                  Este é o perfil que você deseja colocar no ranking?
                </h3>
                <p className="text-xs text-gray-400">
                  Confira atentamente os dados reais verificados antes de avançar para o destaque.
                </p>
              </div>

              <div className="p-4 bg-[#0a0a0b] rounded-xl border border-gray-800 flex items-center gap-4">
                <OfficialAvatar
                  avatarUrl={profile.avatarUrl}
                  platform={profile.platform}
                  creatorName={profile.creatorName}
                  size="md"
                  showUnavailableText={false}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white uppercase truncate">
                      {profile.creatorName}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#16161a] border border-gray-800 text-orange-400 uppercase">
                      {platformMeta.name}
                    </span>
                  </div>
                  <div className="text-xs text-orange-400 font-mono truncate">
                    {platformMeta.prefix}{profile.username}
                  </div>
                  <div className="text-[11px] text-gray-400 font-mono mt-0.5">
                    {typeof profile.metrics?.followers === 'number' && profile.metrics.followers !== null
                      ? `${formatFollowers(profile.metrics.followers)} seguidores oficiais`
                      : 'Seguidores não disponíveis para consulta nesta plataforma.'}
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep('result')}
                  className="flex-1 py-3 px-4 bg-[#16161a] hover:bg-gray-800 border border-gray-800 text-gray-300 text-xs font-bold uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>← VOLTAR</span>
                </button>

                <button
                  type="button"
                  id="btn-sim-este-e-meu-perfil"
                  onClick={() => setStep('declaration')}
                  className="flex-2 py-3 px-4 bg-orange-600 hover:bg-orange-500 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-md shadow-orange-600/25 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>✓ SIM, ESTE É MEU PERFIL</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 3.5: Ownership Declaration & Authorization */}
          {step === 'declaration' && profile && platformMeta && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#16161a] border border-gray-800 text-gray-300">
                <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider text-orange-400 mb-1.5">
                  <ShieldCheck className="w-4 h-4 text-orange-400" />
                  <span>Declaração Formal de Titularidade</span>
                </div>
                <p className="text-xs text-gray-400 leading-relaxed">
                  Para proteger a autenticidade do ranking e a reputação dos criadores, confirme que você é o responsável ou possui autorização concedida para este destaque.
                </p>
              </div>

              <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#0a0a0b] border border-gray-800 cursor-pointer hover:border-gray-700 transition-colors">
                <input
                  type="checkbox"
                  id="checkbox-declaration"
                  checked={declarationAccepted}
                  onChange={(e) => setDeclarationAccepted(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded border-gray-700 text-orange-600 focus:ring-orange-500 bg-[#16161a]"
                />
                <span className="text-xs text-gray-300 leading-relaxed font-medium">
                  Declaro expressamente que <strong>sou o criador/titular de {platformMeta.prefix}{profile.username}</strong> ou possuo autorização formal concedida para promovê-lo no Social Battle.
                </span>
              </label>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep('confirm')}
                  className="flex-1 py-2.5 px-4 bg-[#16161a] hover:bg-gray-800 border border-gray-800 text-gray-300 text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer"
                >
                  Voltar
                </button>

                <button
                  type="button"
                  id="btn-confirm-declaration-continue"
                  disabled={!declarationAccepted || isLoading}
                  onClick={handleConfirmDeclaration}
                  className="flex-2 py-2.5 px-4 bg-orange-600 hover:bg-orange-500 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-md shadow-orange-600/20 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Continuar para Investimento</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: Choose Value / Sponsorship Tier */}
          {step === 'amount' && profile && (
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                  Escolha o Valor do Destaque Patrocinado
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[25, 50, 100, 250, 500, 1000].map((val) => {
                    const isSelected = selectedAmount === val && !customAmount;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => {
                          setSelectedAmount(val);
                          setCustomAmount('');
                        }}
                        className={`py-2.5 px-3 rounded-xl border text-center font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-white text-black border-white shadow-md'
                            : 'bg-[#16161a] border-gray-800 text-gray-300 hover:bg-gray-800'
                        }`}
                      >
                        {formatCurrency(val)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">
                  Ou digite um valor personalizado (R$):
                </label>
                <input
                  type="number"
                  placeholder="Ex: 350"
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  className="w-full bg-[#16161a] border border-gray-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 font-mono"
                  min="10"
                />
              </div>

              {/* Projected Rank Position Card */}
              <div className="p-3.5 rounded-xl bg-[#16161a] border border-gray-800 flex items-center justify-between">
                <div>
                  <div className="text-[10px] uppercase font-bold text-orange-400 tracking-wider">
                    Posição Estimada no Ranking
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    Definida exclusivamente pelo valor do destaque
                  </div>
                </div>
                <div className="flex items-center gap-2 bg-[#0a0a0b] border border-gray-800 px-3 py-1.5 rounded-xl">
                  <Award className="w-4 h-4 text-orange-500" />
                  <span className="text-base font-black text-white font-mono">
                    #{projectedRank}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#0a0a0b] border border-gray-800 text-[11px] text-gray-400">
                ⚠️ <strong>Regra de Ativação:</strong> O perfil só aparece publicamente no ranking após a confirmação bancária do pagamento.
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep('confirm')}
                  className="flex-1 py-2.5 px-4 bg-[#16161a] hover:bg-gray-800 border border-gray-800 text-gray-300 text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer"
                >
                  Voltar
                </button>

                <button
                  type="button"
                  id="btn-ir-para-pagamento"
                  onClick={handleProceedToPayment}
                  disabled={currentAmount < 10 || isLoading}
                  className="flex-2 py-2.5 px-4 bg-orange-600 hover:bg-orange-500 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-md shadow-orange-600/20 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Pagar {formatCurrency(currentAmount)}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: Checkout (Pix & Confirmation) */}
          {step === 'checkout' && createdOrder && profile && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#16161a] border border-gray-800 text-center space-y-1">
                <div className="text-[11px] text-gray-400 uppercase font-bold tracking-wider">
                  Total a pagar para destacar {profile.creatorName}:
                </div>
                <div className="text-2xl font-black text-white font-mono">
                  {formatCurrency(createdOrder.amount)}
                </div>
              </div>

              {/* Pix Payment Option */}
              <div className="p-4 rounded-xl bg-[#0a0a0b] border border-gray-800 space-y-3 text-center">
                <div className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider text-orange-400">
                  <QrCode className="w-4 h-4 text-orange-500" />
                  <span>Pague via PIX Instantâneo</span>
                </div>

                {createdOrder.pixQrCodeUrl && (
                  <div className="flex justify-center">
                    <div className="p-2 bg-white rounded-xl shadow-md">
                      <img
                        src={createdOrder.pixQrCodeUrl}
                        alt="QR Code Pix"
                        className="w-36 h-36 object-contain"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <button
                    type="button"
                    onClick={copyPixToClipboard}
                    className="w-full py-2.5 px-4 bg-[#16161a] hover:bg-gray-800 border border-gray-800 text-gray-200 text-xs font-mono font-bold rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    {copiedPix ? <Check className="w-4 h-4 text-orange-400" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedPix ? 'Chave Copiada com Sucesso!' : 'Copiar Código PIX (Copia e Cola)'}</span>
                  </button>
                </div>
              </div>

              {/* Simulation Action: Simulate Webhook Approval */}
              <div className="pt-1">
                <button
                  type="button"
                  id="btn-confirmar-pagamento-instantaneo"
                  disabled={isProcessingPayment}
                  onClick={handleConfirmPayment}
                  className="w-full py-3 px-4 bg-orange-600 hover:bg-orange-500 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-md shadow-orange-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  {isProcessingPayment ? (
                    <span className="flex items-center gap-2 text-white">
                      <span className="animate-spin">⚙️</span>
                      Processando confirmação bancária...
                    </span>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>CONFIRMAR PAGAMENTO</span>
                    </>
                  )}
                </button>
                <p className="text-center text-[10px] text-gray-500 mt-2 uppercase tracking-wider">
                  🔒 O perfil é ativado e passa a ser exibido no ranking público somente após a confirmação.
                </p>
              </div>
            </div>
          )}

          {/* STEP 6: Success & Ranking Confirmation */}
          {step === 'success' && profile && (
            <div className="space-y-5 text-center py-3">
              <div className="w-14 h-14 rounded-full bg-orange-600/20 border-2 border-orange-500 text-orange-400 mx-auto flex items-center justify-center shadow-lg">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div>
                <h3 className="text-lg font-black text-white uppercase italic tracking-tight">Destaque Ativado com Sucesso!</h3>
                <p className="text-xs text-gray-400 mt-1">
                  O perfil <strong>{profile.creatorName}</strong> acaba de ingressar no painel público.
                </p>
              </div>

              {confirmedPosition && (
                <div className="p-3.5 rounded-xl bg-[#16161a] border border-gray-800 inline-block px-8">
                  <div className="text-[11px] uppercase font-bold text-orange-400 tracking-wider">Nova Posição Oficial</div>
                  <div className="text-2xl font-black text-white font-mono mt-0.5">
                    #{confirmedPosition}
                  </div>
                </div>
              )}

              <button
                type="button"
                id="btn-ver-ranking-atualizado"
                onClick={onClose}
                className="w-full py-3 px-4 bg-orange-600 hover:bg-orange-500 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-md cursor-pointer"
              >
                VER NO PAINEL SOCIAL BATTLE
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
