# Fase 1 — Base, login e grupo: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** projeto Next.js + Supabase funcionando com login por código no e-mail, perfil, criação de grupo, entrada por código ou link de convite e gestão do grupo (sair, remover, transferir admin, novo código), versionado no GitHub e publicado na Vercel.

**Architecture:** Next.js App Router (pasta `src/`) conversa com o Supabase via `@supabase/ssr`. O `proxy.ts` só renova a sessão. Toda escrita com regra de grupo é uma função SQL `security definer` chamada por RPC, e a leitura é protegida por RLS. O banco é desenvolvido no Supabase local (Docker) com migrations versionadas e testes pgTAP, depois aplicado no projeto hospedado.

**Tech Stack:** Node 24 · Next.js 16.5 · React 19 · TypeScript · Tailwind CSS 4 · @supabase/supabase-js 2.x · @supabase/ssr 0.12.x · Supabase CLI 2.x (devDependency `supabase`) · Vitest 4 · browser-image-compression 2.x · pgTAP (via `supabase test db`).

**Spec:** `docs/superpowers/specs/2026-12-03-ofensiva-design.md`

## Global Constraints
- Todo texto de interface, comentário de commit e documentação em português do Brasil.
- Segredos só em `.env.local` (no `.gitignore`); `.env.example` versionado com as mesmas chaves e valores vazios.
- Apenas planos gratuitos. Avisar o Lucas antes de qualquer coisa que exija pagamento.
- Fuso `America/Sao_Paulo`.
- Next.js 16: arquivo `src/proxy.ts` exportando `proxy` (nunca `middleware.ts`). No servidor, identificar o usuário com `supabase.auth.getClaims()`, nunca `getSession()`. Nenhum código entre `createServerClient` e `getClaims()` no proxy.
- RLS ligada em toda tabela criada. Tabelas de grupo não têm política de insert/update/delete para `authenticated`: as escritas passam pelas funções SQL.
- v1: cada usuário tem no máximo 1 participação ativa (`saiu_em is null`).
- Código do login: 6 a 8 dígitos (o Supabase pode mandar 8).
- Código de convite: 6 caracteres do alfabeto `ABCDEFGHJKMNPQRSTUVWXYZ23456789`, guardado em maiúsculas sem traço e exibido como `XXX-XXX`.
- Visual: tema escuro simples. O acabamento visual fica para depois (pedido do Lucas); usar só Tailwind limpo e celular primeiro.
- Conferir a documentação atual antes de usar cada biblioteca (regra do Lucas).

## Review Focus
1. **Redirecionamento aberto:** o parâmetro `proximo` (ex.: `/entrar?proximo=/convite/K7PQ2M`) só pode levar a caminhos internos. `//site.com`, `https://...` e `/\site` caem em `/`. Teste na Task 3.
2. **Código de convite digitado de qualquer jeito:** ` k7p-q2m ` precisa virar `K7PQ2M`. Teste na Task 3; a função SQL também normaliza (Task 2).
3. **Código do e-mail colado com espaços** (`123 456`) ou com 8 dígitos precisa ser aceito. Teste na Task 3.
4. **Quem já está num grupo abre um link de convite:** mensagem "Você já participa de um grupo", nada muda. Teste pgTAP na Task 2 e tratamento na Task 5.
5. **Membro removido com a sessão aberta:** RLS deixa de mostrar o grupo e o app manda para `/grupo`. Teste pgTAP na Task 2 e roteamento na Task 5.

---

### Task 1: Esqueleto do projeto

**Files:**
- Create: projeto Next.js na raiz (`package.json`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`)
- Create: `vitest.config.ts`, `src/lib/exemplo.test.ts` (removido na Task 3), `.env.example`, `README.md` (mínimo: como rodar)
- Modify: `.gitignore` (juntar com o gerado pelo create-next-app, mantendo `.env*.local`)

**Interfaces:**
- Produces: scripts npm `dev`, `build`, `lint`, `typecheck` (`tsc --noEmit`), `test` (`vitest run`), `test:db` (`supabase test db`), `db:tipos` (`supabase gen types typescript --local > src/lib/supabase/database.types.ts`). Alias `@/*` → `src/*`.

- [ ] **Step 1:** Criar o app numa pasta temporária do scratchpad com `npx create-next-app@16.5 ofensiva --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --yes` e mover o conteúdo para `C:\OFENSIVA` sem sobrescrever `docs/` e `.gitignore`.
- [ ] **Step 2:** Instalar `vitest` como devDependency e criar `vitest.config.ts` com ambiente `node` e alias `@` → `src`.
- [ ] **Step 3:** Escrever `src/lib/exemplo.test.ts` com `expect(1 + 1).toBe(2)` e rodar `npm test`. Esperado: 1 teste passando.
- [ ] **Step 4:** `layout.tsx` com `lang="pt-BR"`, `<body className="bg-neutral-950 text-neutral-100">`, título "Ofensiva". `page.tsx` com um texto simples "Ofensiva".
- [ ] **Step 5:** Criar `.env.example` com `NEXT_PUBLIC_SUPABASE_URL=` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=` (conferir na doc atual se o nome da chave pública é "publishable" ou "anon" e seguir a doc).
- [ ] **Step 6:** Rodar `npm run lint`, `npm run typecheck`, `npm run build`. Esperado: todos sem erro.
- [ ] **Step 7:** Commit `chore: esqueleto Next.js com Tailwind e Vitest`.

### Task 2: Banco base — perfis, grupos e membros

**Files:**
- Create: `supabase/config.toml` (via `npx supabase init`)
- Create: `supabase/migrations/20261203000100_base_grupos.sql`
- Create: `supabase/tests/01_grupos.test.sql`
- Create: `src/lib/supabase/database.types.ts` (gerado)

**Interfaces:**
- Produces (SQL, schema `public`):
  - `profiles(id uuid pk references auth.users on delete cascade, nome text not null check 1..40, foto_path text, modalidade text not null check in ('musculacao','boxe','outra'), criado_em timestamptz default now())`
  - `groups(id uuid pk default gen_random_uuid(), nome text not null check 1..40, codigo_convite text unique not null, criado_por uuid not null references auth.users, criado_em timestamptz default now())`
  - `group_members(id uuid pk default gen_random_uuid(), group_id uuid not null references groups, user_id uuid not null references auth.users, papel text not null check in ('admin','membro'), entrou_em timestamptz default now(), saiu_em timestamptz)`; índice único parcial `(user_id) where saiu_em is null`.
  - `meu_grupo_id() returns uuid` (stable, security definer): grupo ativo de `auth.uid()` ou null.
  - `gerar_codigo_convite() returns text`: 6 caracteres aleatórios do alfabeto global, repetindo até não colidir.
  - RPCs (todas `security definer`, `set search_path = ''`, exigem `auth.uid()` não nulo e perfil existente):
    - `criar_grupo(p_nome text) returns groups`
    - `entrar_no_grupo(p_codigo text) returns groups`: normaliza com `upper` e remoção de `-` e espaços.
    - `sair_do_grupo() returns void`
    - `remover_membro(p_user_id uuid) returns void`
    - `transferir_admin(p_user_id uuid) returns void`
    - `gerar_novo_codigo() returns text`
  - Erros com `raise exception '<codigo>'`, códigos: `nao_autenticado`, `perfil_incompleto`, `ja_tem_grupo`, `codigo_invalido`, `sem_grupo`, `nao_admin`, `transfira_admin`, `membro_invalido`, `nome_invalido`.
- RLS:
  - `profiles`: select se `id = auth.uid()` ou se o perfil é de membro ativo de `meu_grupo_id()`; insert e update só `id = auth.uid()`.
  - `groups`: select só `id = meu_grupo_id()`.
  - `group_members`: select só `group_id = meu_grupo_id()`.

- [ ] **Step 1:** Rodar `npx supabase init` e `npx supabase start` (Docker precisa estar aberto). Anotar a URL e a chave pública locais no `.env.local`.
- [ ] **Step 2: Escrever os testes pgTAP** em `supabase/tests/01_grupos.test.sql`. Usam usuários criados em `auth.users` dentro da transação e `set local role authenticated` + `set local request.jwt.claims` para simular cada um. Asserções:
  - `criar_grupo('Galera')` por A → A vira admin; `groups.codigo_convite ~ '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$'`.
  - Sem perfil → `criar_grupo` lança `perfil_incompleto`.
  - A cria um segundo grupo → `ja_tem_grupo`.
  - B `entrar_no_grupo(lower(código com traço e espaços))` → B é membro.
  - B tenta entrar de novo (outro grupo ou o mesmo) → `ja_tem_grupo` (Review Focus 4).
  - `entrar_no_grupo('ZZZZZZ')` → `codigo_invalido`.
  - C (fora do grupo) não vê o grupo, os membros nem os perfis de A e B (`select count(*) = 0`).
  - B chama `remover_membro(A)` → `nao_admin`.
  - A `remover_membro(B)` → `saiu_em` preenchido; B passa a ver 0 linhas de `groups` e `group_members` (Review Focus 5).
  - B pode entrar de novo depois de removido (nova linha).
  - A `sair_do_grupo()` com B ativo → `transfira_admin`.
  - A `transferir_admin(B)` → B admin, A membro; então A `sair_do_grupo()` funciona.
  - Último membro admin sai sem erro.
  - `gerar_novo_codigo()` por admin → código muda e o antigo dá `codigo_invalido`; por membro → `nao_admin`.
  - Insert direto em `groups` e `group_members` como `authenticated` → negado.
  - Update de `profiles` de outra pessoa → 0 linhas afetadas.
- [ ] **Step 3:** Rodar `npm run test:db`. Esperado: FAIL (tabelas não existem).
- [ ] **Step 4:** Escrever a migration com tabelas, índices, RLS, `meu_grupo_id`, `gerar_codigo_convite` e as RPCs acima. `grant execute` das RPCs só para `authenticated`; `revoke` de `public`/`anon`.
- [ ] **Step 5:** `npx supabase db reset` e `npm run test:db`. Esperado: todos passando.
- [ ] **Step 6:** `npm run db:tipos`. Esperado: arquivo gerado com as tabelas e funções.
- [ ] **Step 7:** Commit `feat(db): perfis, grupos, membros com RLS e funções de grupo`.

### Task 3: Clientes Supabase, proxy, validações e login por código

**Files:**
- Create: `src/lib/supabase/cliente.ts`, `src/lib/supabase/servidor.ts`, `src/lib/supabase/proxy.ts`, `src/proxy.ts`
- Create: `src/lib/validacao.ts`, `src/lib/validacao.test.ts`
- Create: `src/lib/erros.ts`, `src/lib/erros.test.ts`
- Create: `src/app/entrar/page.tsx`, `src/app/entrar/acoes.ts`, `src/app/sair/route.ts`
- Modify: `supabase/config.toml` (template de e-mail com o código)
- Delete: `src/lib/exemplo.test.ts`

**Interfaces:**
- Consumes: `Database` de `database.types.ts` (Task 2).
- Produces:
  - `criarClienteNavegador(): SupabaseClient<Database>` (cliente.ts)
  - `criarClienteServidor(): Promise<SupabaseClient<Database>>` (servidor.ts, usa `cookies()` do Next)
  - `atualizarSessao(request: NextRequest): Promise<NextResponse>` (lib/supabase/proxy.ts), chamado por `proxy()` em `src/proxy.ts` com `matcher` que ignora `_next/static`, `_next/image`, ícones e imagens.
  - `usuarioAtual(): Promise<{ id: string; email: string } | null>` (servidor.ts, via `getClaims()`).
  - validacao.ts: `normalizarEmail(s: string): string | null`, `normalizarCodigoLogin(s: string): string | null` (só dígitos, 6 a 8), `normalizarCodigoConvite(s: string): string | null`, `formatarCodigoConvite(c: string): string` (`K7PQ2M` → `K7P-Q2M`), `validarNome(s: string): string | null` (trim, 1–40), `caminhoSeguro(s: string | null | undefined): string`.
  - erros.ts: `mensagemDeErro(e: unknown): string`. Mapeia os códigos da Task 2 para frases em português; o padrão é "Algo deu errado. Tente de novo."
  - Server actions em `entrar/acoes.ts`: `enviarCodigo(formData)` e `confirmarCodigo(formData)`.

- [ ] **Step 1: Escrever `validacao.test.ts`:**
  - `normalizarEmail('  Ana@Exemplo.COM ')` → `'ana@exemplo.com'`; `normalizarEmail('ana@')` → `null`.
  - `normalizarCodigoLogin('123 456')` → `'123456'`; `'12345678'` → `'12345678'`; `'12345'` → `null`; `'12a456'` → `null` (Review Focus 3).
  - `normalizarCodigoConvite(' k7p-q2m ')` → `'K7PQ2M'`; `'K7PQ2'` → `null`; `'K7PQ2I'` → `null`, porque `I` não está no alfabeto (Review Focus 2).
  - `formatarCodigoConvite('K7PQ2M')` → `'K7P-Q2M'`.
  - `validarNome('  Lucas ')` → `'Lucas'`; `''` → `null`; 41 caracteres → `null`.
  - `caminhoSeguro('/convite/K7PQ2M')` → igual; `'//mal.com'`, `'https://mal.com'`, `'/\\mal.com'`, `null`, `'convite'` → `'/'` (Review Focus 1).
- [ ] **Step 2:** Escrever `erros.test.ts`: `mensagemDeErro({ message: 'ja_tem_grupo' })` → `'Você já participa de um grupo.'`; `mensagemDeErro(new Error('qualquer'))` → `'Algo deu errado. Tente de novo.'`.
- [ ] **Step 3:** `npm test`. Esperado: FAIL (módulos não existem).
- [ ] **Step 4:** Implementar `validacao.ts` e `erros.ts`. `npm test`. Esperado: PASS.
- [ ] **Step 5:** Implementar os clientes e o proxy seguindo o guia atual "Setting up Server-Side Auth for Next.js" do Supabase (cookies `getAll`/`setAll`).
- [ ] **Step 6:** Tela `/entrar` em duas etapas na mesma página: e-mail → "Enviamos um código para seu e-mail" → campo do código (`inputMode="numeric"`, `autoComplete="one-time-code"`). `enviarCodigo` chama `signInWithOtp({ email, options: { shouldCreateUser: true } })`. `confirmarCodigo` chama `verifyOtp({ email, token, type: 'email' })` e redireciona para `caminhoSeguro(proximo)`. Botão "Reenviar código" e erros pelo `mensagemDeErro`.
- [ ] **Step 7:** No `supabase/config.toml`, configurar o template de login para mostrar o código (`{{ .Token }}`; conferir o nome da variável na doc atual) em vez do link. Rodar `npx supabase stop && npx supabase start`.
- [ ] **Step 8:** `src/app/sair/route.ts` (POST): `signOut()` e redireciona para `/entrar`.
- [ ] **Step 9:** Manual: `npm run dev`, entrar com um e-mail qualquer, ler o código no Mailpit local (URL mostrada por `npx supabase status`), confirmar. Esperado: chega em `/`.
- [ ] **Step 10:** `npm run lint && npm run typecheck && npm test && npm run build`. Esperado: tudo verde.
- [ ] **Step 11:** Commit `feat: login por código no e-mail`.

### Task 4: Perfil (nome, modalidade e foto opcional)

**Files:**
- Create: `supabase/migrations/20261203000200_avatares.sql`, `supabase/tests/02_avatares.test.sql`
- Create: `src/lib/imagem/comprimir.ts`, `src/lib/imagem/comprimir.test.ts`
- Create: `src/app/boas-vindas/page.tsx`, `src/app/boas-vindas/acoes.ts`
- Create: `src/components/FormularioPerfil.tsx` (reutilizado na Task 6)
- Create: `src/lib/perfil.ts`

**Interfaces:**
- Consumes: `criarClienteServidor`, `usuarioAtual`, `validarNome`, `mensagemDeErro`.
- Produces:
  - Bucket privado `avatares`; caminho `{user_id}/{uuid}.jpg`. Políticas em `storage.objects`: insert, update e delete só quando a primeira pasta = `auth.uid()`; select para o próprio usuário ou membros do mesmo grupo ativo.
  - `opcoesCompressao(tipo: 'avatar' | 'checkin'): { maxWidthOrHeight: number; maxSizeMB: number; fileType: 'image/jpeg'; useWebWorker: true }`. Avatar: 512 px e 0,1 MB; check-in: 1280 px e 0,2 MB (este é usado na Fase 2).
  - `comprimirImagem(arquivo: File, tipo): Promise<File>` (usa `browser-image-compression`).
  - `salvarPerfil(formData)` (server action): faz upsert em `profiles` com `nome`, `modalidade` e `foto_path`.
  - Tipos em `perfil.ts`: `type Profile = Tables<'profiles'>` (helper `Tables` do `database.types.ts`). Em `grupo.ts` (Task 5): `type Group = Tables<'groups'>` e `type Membro = Tables<'group_members'>`.
  - `buscarMeuPerfil(): Promise<Profile | null>` e `urlFoto(path: string | null): Promise<string | null>` (URL assinada de 1h) em `perfil.ts`.

- [ ] **Step 1:** Testes pgTAP `02_avatares.test.sql`: A envia em `A/x.jpg` → ok; A envia em `B/x.jpg` → negado; B (mesmo grupo) lê `A/x.jpg` → ok; C (fora) lê → 0 linhas.
- [ ] **Step 2:** `comprimir.test.ts`: `opcoesCompressao('avatar')` → `maxWidthOrHeight: 512, maxSizeMB: 0.1`; `opcoesCompressao('checkin')` → `1280` e `0.2`.
- [ ] **Step 3:** Rodar `npm test` e `npm run test:db`. Esperado: FAIL.
- [ ] **Step 4:** Implementar a migration do bucket e das políticas e o `comprimir.ts`. `npx supabase db reset`, `npm run test:db`, `npm test`. Esperado: PASS.
- [ ] **Step 5:** Tela `/boas-vindas` com `FormularioPerfil`: nome, modalidade (3 botões: Musculação, Boxe, Outra) e foto opcional. A compressão e o upload rodam no navegador, e o server action grava o caminho.
- [ ] **Step 6:** Manual: perfil salvo, foto aparece por URL assinada. `npm run lint && npm run typecheck && npm run build`.
- [ ] **Step 7:** Commit `feat: perfil com foto opcional comprimida`.

### Task 5: Grupo — criar, entrar por código e link de convite, roteamento

**Files:**
- Create: `src/lib/grupo.ts`
- Create: `src/lib/roteamento.ts`, `src/lib/roteamento.test.ts`
- Create: `src/app/grupo/page.tsx`, `src/app/grupo/acoes.ts`
- Create: `src/app/convite/[codigo]/page.tsx`
- Modify: `src/app/page.tsx` (início provisório: nome do grupo, membros e botão sair da conta)

**Interfaces:**
- Consumes: RPCs `criar_grupo` e `entrar_no_grupo`; `buscarMeuPerfil`; `normalizarCodigoConvite`; `caminhoSeguro`.
- Produces:
  - `buscarMeuGrupo(): Promise<{ grupo: Group; membros: (Membro & { perfil: Profile })[]; souAdmin: boolean } | null>` em `grupo.ts` (só membros ativos).
  - `destinoObrigatorio(estado: { logado: boolean; temPerfil: boolean; temGrupo: boolean }, caminho: string): string | null` em `roteamento.ts`. Ordem: sem login → `/entrar?proximo=<caminho>`; sem perfil → `/boas-vindas?proximo=<caminho>`; sem grupo e fora de `/grupo` e `/convite/*` → `/grupo`; senão `null`. Cada página protegida chama isso no servidor e faz `redirect`.
  - Server actions `criarGrupo(formData)` e `entrarNoGrupo(formData)`.

- [ ] **Step 1:** `roteamento.test.ts`:
  - Deslogado em `/convite/K7PQ2M` → `/entrar?proximo=%2Fconvite%2FK7PQ2M`.
  - Logado sem perfil em `/` → `/boas-vindas?proximo=%2F`.
  - Com perfil, sem grupo, em `/` → `/grupo`.
  - Com perfil, sem grupo, em `/convite/K7PQ2M` → `null`.
  - Com tudo, em `/` → `null`.
  - Removido do grupo (sem grupo) em `/perfil` → `/grupo` (Review Focus 5).
- [ ] **Step 2:** `npm test`. Esperado: FAIL.
- [ ] **Step 3:** Implementar `roteamento.ts`. `npm test`. Esperado: PASS.
- [ ] **Step 4:** `/grupo`: dois blocos, "Criar grupo" (nome) e "Entrar com código". O sucesso vai para `/`.
- [ ] **Step 5:** `/convite/[codigo]`: mostra "Você foi convidado" e um botão Entrar que chama `entrarNoGrupo`. Se já participar de um grupo, mostra "Você já participa de um grupo" e um link para o início (Review Focus 4).
- [ ] **Step 6:** Início provisório em `/`: nome do grupo, lista de membros com foto/nome e o código formatado.
- [ ] **Step 7:** Manual com dois navegadores (um normal e um anônimo): A cria o grupo e B entra pelo link. `npm run lint && npm run typecheck && npm run build`.
- [ ] **Step 8:** Commit `feat: criar grupo e entrar por código ou link`.

### Task 6: Tela Perfil e grupo — editar perfil, convite e ações do admin

**Files:**
- Create: `src/app/perfil/page.tsx`, `src/app/perfil/acoes.ts`
- Create: `src/components/ConfirmarAcao.tsx` (diálogo "tem certeza?")

**Interfaces:**
- Consumes: `FormularioPerfil`, `buscarMeuGrupo`, `formatarCodigoConvite`, RPCs `sair_do_grupo`, `remover_membro`, `transferir_admin` e `gerar_novo_codigo`.
- Produces: server actions `sairDoGrupo()`, `removerMembro(userId)`, `transferirAdmin(userId)` e `gerarNovoCodigo()`, todas com `revalidatePath('/perfil')` e erros via `mensagemDeErro`.

- [ ] **Step 1:** Seção do perfil reutilizando `FormularioPerfil`.
- [ ] **Step 2:** Seção do convite: código `XXX-XXX`, botão Copiar link (`<origem>/convite/<código>`) e botão Compartilhar (`navigator.share` quando existir).
- [ ] **Step 3:** Seção do admin (só se `souAdmin`): lista de membros com Remover e Tornar admin, e o botão Gerar novo código, tudo com confirmação.
- [ ] **Step 4:** Botão Sair do grupo, com confirmação. Se vier `transfira_admin`, mostrar "Antes de sair, passe o cargo de admin para outra pessoa."
- [ ] **Step 5:** Manual: remover B (B, ao recarregar, cai em `/grupo`), transferir admin, gerar código novo (o link antigo dá "Código inválido"), sair. `npm run lint && npm run typecheck && npm test && npm run test:db && npm run build`.
- [ ] **Step 6:** Commit `feat: tela de perfil e gestão do grupo`.

### Task 7: GitHub, Supabase hospedado e Vercel (com o Lucas)

**Files:**
- Modify: `README.md` (como rodar local, variáveis, como aplicar migrations, como testar)

Passos que dependem de login do Lucas são pedidos a ele com passo a passo. Nada de segredo vai para o chat ou para o git.

- [ ] **Step 1:** GitHub: o Lucas cria um repositório **privado** vazio `ofensiva` e informa a URL. `git remote add origin <url>` e `git push -u origin main`; o login acontece no navegador pelo Git Credential Manager.
- [ ] **Step 2:** Supabase: o Lucas cria o projeto gratuito (região São Paulo), depois `npx supabase login` e `npx supabase link --project-ref <ref>` no terminal dele, e `npx supabase db push`. Configurar no painel: template do e-mail com o código (igual ao local) e Site URL / Redirect URLs com o domínio da Vercel.
- [ ] **Step 3:** Conferir na doc atual o limite de e-mails do SMTP padrão do Supabase e avisar o Lucas. Se for baixo demais para o grupo, passar o passo a passo do Resend gratuito.
- [ ] **Step 4:** Vercel: o Lucas importa o repositório (plano Hobby) e cadastra `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Cada push gera um link de teste.
- [ ] **Step 5:** README atualizado; commit `docs: README da fase 1` e push.
- [ ] **Step 6:** Verificação final: `npm run lint && npm run typecheck && npm test && npm run test:db && npm run build`. Esperado: tudo verde. Entregar ao Lucas o roteiro de teste manual no celular (login, perfil, criar grupo, convidar, remover, transferir, novo código, sair).
