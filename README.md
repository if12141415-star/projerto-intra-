# ⚔️ Social Battle — Arquitetura Serverless & Guia de Deploy na Vercel

Plataforma competitiva de destaque patrocinado e desafios de redes sociais com verificação oficial de métricas e ranking server-authoritative.

---

## 🏛️ Visão Geral da Arquitetura

O projeto foi 100% preparado para rodar em ambiente **Serverless na Vercel**, sem dependência de processos Node.js rodando continuamente.

```
                  ┌───────────────────────────────┐
                  │      Frontend Web (React)     │
                  │   Vite + Tailwind CSS Bento   │
                  └──────────────┬────────────────┘
                                 │
                                 ▼
                  ┌───────────────────────────────┐
                  │         Vercel Edge           │
                  │ (CDN + Static Asset Serving)  │
                  └──────────────┬────────────────┘
                                 │
                                 ▼
                  ┌───────────────────────────────┐
                  │   Vercel Serverless API       │
                  │          (/api/*)             │
                  └───────┬──────────────┬────────┘
                          │              │
                          ▼              ▼
       ┌────────────────────────┐  ┌─────────────────────────┐
       │   Banco de Dados       │  │  APIs Oficiais Redes    │
       │ (Postgres/Neon/Supabase)│  │ (YouTube, GitHub, etc.) │
       └────────────────────────┘  └─────────────────────────┘
```

---

## 🚀 Endpoints Serverless Criados

| Endpoint | Método | Descrição |
|---|---|---|
| `/api/profile/fetch` | `GET` | Consulta e valida métricas de perfil diretamente nas APIs oficiais das redes sociais com rate limiting. |
| `/api/profiles` | `GET`, `POST` | Lista perfis verificados e cadastra novos perfis com declaração de titularidade e proteção anti-tampering. |
| `/api/ranking` | `GET` | Retorna o ranking público patrocinado (calculado estritamente por valor pago confirmado) ou o ranking por seguidores oficiais. |
| `/api/challenge` | `GET`, `POST` | Gerencia batalhas 1v1 da comunidade, votações com proteção contra spam e comentários moderados. |
| `/api/auth` | `GET`, `POST` | Autenticação e emissão de tokens criptografados com HMAC SHA-256 usando `AUTH_SECRET`. |
| `/api/payments` | `POST` | Geração de cobranças PIX e confirmação segura de ordens patrocinadas. |
| `/api/stats` | `GET` | Métricas agregadas da plataforma (volume patrocinado, total de criadores, duelos ativos). |

---

## 🛡️ Camadas de Proteção & Segurança

1. **Anti-Manipulação de Posição**:
   - As posições do ranking nunca são enviadas pelo navegador.
   - O cálculo é 100% server-authoritative (`paidAmount DESC`, desempate por `confirmedAt ASC`).
2. **Anti-Alteração de Seguidores**:
   - Ao cadastrar um perfil, o backend substitui qualquer dado enviado pelo cliente por métricas oficiais validadas pelo servidor.
3. **Rate Limiting Serverless**:
   - Proteção integrada contra chamadas excessivas por IP em todas as rotas da API.
4. **Segurança de Chaves**:
   - Nenhuma chave secreta (`DATABASE_URL`, `SOCIAL_API_KEYS`, `AUTH_SECRET`, `PAYMENT_API_KEY`) possui prefixo público e nunca é enviada ao navegador.

---

## 📦 Como Fazer o Deploy na Vercel

### Opção 1: Deploy via Painel da Vercel (Recomendado)

1. Faça o push do código para o seu repositório no **GitHub**, **GitLab** ou **Bitbucket**.
2. Acesse [vercel.com](https://vercel.com) e clique em **"Add New Project"**.
3. Importe o repositório do projeto.
4. Configure as seguintes opções de Build:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. Em **Environment Variables**, adicione as variáveis necessárias (veja abaixo).
6. Clique em **Deploy**.

---

### Opção 2: Deploy via Vercel CLI

Instale e execute a Vercel CLI no terminal:

```bash
# 1. Instalar a CLI da Vercel
npm install -g vercel

# 2. Login na sua conta
vercel login

# 3. Executar o deploy
vercel

# 4. Para deploy em produção:
vercel --prod
```

---

## 🔑 Variáveis de Ambiente na Vercel

Configure estas variáveis no painel da Vercel (**Settings** > **Environment Variables**):

```env
# 1. Banco de Dados Externo (Postgres, Neon, Supabase ou Vercel Postgres)
DATABASE_URL="postgres://user:password@hostname:5432/social_battle_db"

# 2. Chaves das APIs das Redes Sociais
SOCIAL_API_KEYS='{"youtube":"...","instagram":"...","tiktok":"...","twitchClientId":"...","twitchClientSecret":"...","github":"...","twitter":"..."}'

# Ou individualmente:
YOUTUBE_API_KEY="AIzaSy..."
GITHUB_TOKEN="ghp_..."
TWITCH_CLIENT_ID="..."
TWITCH_CLIENT_SECRET="..."

# 3. Segredo de Autenticação (obrigatório, mínimo 32 caracteres)
AUTH_SECRET="sua-chave-secreta-de-autenticacao-super-segura-32-chars"

# 4. Gateway de Pagamento PIX (Asaas, MercadoPago, etc.)
PAYMENT_API_KEY="sec_..."

# 5. Storage Externo de Imagens (Opcional - Supabase / AWS S3)
STORAGE_ACCESS_KEY=""
STORAGE_SECRET_KEY=""
STORAGE_BUCKET="social-battle-assets"
```

---

## 💻 Desenvolvimento Local

```bash
# Instalar dependências
npm install

# Iniciar ambiente local com suporte total aos endpoints serverless
npm run dev

# Checar tipagem TypeScript
npm run lint

# Testar build de produção
npm run build
```

O dev server rodará em `http://localhost:3000` emulando as funções serverless com paridade idêntica à Vercel.
