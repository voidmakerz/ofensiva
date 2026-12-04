# Ofensiva

PWA em português para manter a ofensiva (sequência) de treinos com o grupo.

Stack: Next.js 16 (App Router) + Supabase (Auth, Postgres, Storage) + Tailwind. Hospedagem na Vercel (região `gru1`, São Paulo).

## Rodar no computador

Precisa de Node 20+ e do Docker Desktop aberto (o Supabase local roda em containers).

```bash
npm install
npx supabase start            # sobe o banco, o login e o Mailpit locais
npx supabase status           # mostra a URL da API e a chave publishable
cp .env.example .env.local    # preencha com os valores do status
npm run dev                   # http://localhost:3000
```

Os e-mails com o código de login não saem de verdade no ambiente local: eles aparecem no Mailpit, em http://127.0.0.1:54324.

Para testar no celular pela rede local, abra `http://<ip-do-computador>:3000` no navegador do celular.

## O que já funciona

- **Fase 1:** login por código no e-mail, perfil com foto, criar grupo e entrar por convite, sair do grupo e remover membro.
- **Fase 2:**
  - Rotina de treino: de 2 a 6 dias. Uma mudança vale a partir da próxima segunda; no mesmo dia em que a rotina foi definida, a correção vale na hora.
  - Check-in diário com foto, modalidade, comentário e "treino mínimo": um por dia.
  - Feed do grupo com reações (🔥 💪 👏 🥊 ❤️). Ninguém reage ao próprio check-in, e quem saiu do grupo aparece como "Ex-membro".

As guardas de acesso (login, perfil, grupo e rotina) rodam no `src/proxy.ts`, antes da página renderizar.

## Variáveis de ambiente

Ficam em `.env.local`, que nunca vai para o git. O modelo está em `.env.example`.

| Variável | Onde pegar |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `npx supabase status` (local) ou Project Settings → Data API (nuvem) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `npx supabase status` (local) ou Project Settings → API Keys, chave `sb_publishable_…` (nuvem) |

Na Vercel, as mesmas duas variáveis ficam em Settings → Environment Variables.

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run lint` | ESLint |
| `npm run typecheck` | Checagem de tipos do TypeScript |
| `npm test` | Testes unitários (Vitest) |
| `npm run test:db` | Testes do banco (pgTAP), com o Supabase local rodando |
| `npm run build` | Build de produção |
| `npm run db:tipos` | Regera `src/lib/supabase/database.types.ts` a partir do banco local |

## Banco de dados

As mudanças no banco ficam em `supabase/migrations/`. Para aplicar no Supabase da nuvem (projeto já vinculado com `npx supabase link`):

```bash
npx supabase db push --remote --dry-run   # confere o que vai ser aplicado
npx supabase db push --remote
```

## E-mail de login na nuvem

O envio padrão do Supabase só entrega para a equipe do projeto e manda 2 e-mails por hora. Por isso, o projeto da nuvem usa SMTP próprio (Authentication → Emails → SMTP Settings). Os modelos **Magic Link** e **Confirm signup** precisam mostrar o código (`{{ .Token }}`). O conteúdo está em `supabase/templates/codigo.html`.
