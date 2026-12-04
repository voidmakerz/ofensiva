# Fase 2 — Rotina, check-in com foto e feed: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** cada pessoa define a própria rotina de treino, faz 1 check-in por dia com foto e vê o feed do grupo com reações.

**Architecture:** segue a Fase 1. As escritas com regra são funções SQL `security definer` chamadas por RPC: definir rotina, fazer check-in e alternar reação. A leitura é protegida por RLS. A data do check-in vem do servidor, no fuso de São Paulo. A foto é comprimida no navegador, vai para o bucket privado `checkins` e é exibida por URL assinada. Ofensiva, metas e pontos não entram aqui: são da Fase 3.

**Tech Stack:** o mesmo da Fase 1 (Next.js 16.5, React 19, Supabase, Tailwind 4, Vitest 5, pgTAP), sem dependências novas. Datas com `Intl.DateTimeFormat` e `timeZone: 'America/Sao_Paulo'`.

**Spec:** `docs/superpowers/specs/2026-12-03-ofensiva-design.md`, §4.1, §4.2, §6 (Fotos) e §7 (tabelas `rotinas`, `checkins`, `reacoes`).

## Global Constraints
- Todo texto de interface, mensagem de commit e documentação em português do Brasil.
- Antes de escrever código Next.js, ler o guia relevante em `node_modules/next/dist/docs/` (regra do `AGENTS.md`). Seguir os padrões já usados no projeto: `src/proxy.ts`, `getClaims()` via `usuarioAtual()`, Suspense em volta de leituras dinâmicas e actions que redirecionam direto para o destino final (`destinoAposAcao`).
- Fuso único `America/Sao_Paulo`; semana de segunda a domingo.
- RLS ligada em toda tabela nova. Sem insert/update/delete direto para `authenticated` em `rotinas`, `checkins` e `reacoes`: as escritas passam pelas funções SQL.
- Funções SQL: `security definer`, `set search_path = ''`, `revoke` de `public`/`anon`, `grant execute` só para `authenticated`. Erros com `raise exception '<codigo>'`.
- Rotina: dias de 1 (seg) a 7 (dom), de 2 a 6 dias. Fim de semana permitido, nunca obrigatório.
- Check-in: 1 por pessoa por dia (`unique (user_id, data_local)`). Foto obrigatória, modalidade (`musculacao`/`boxe`/`outra`) pré-preenchida com a do perfil, comentário opcional (até 280 caracteres), marcação "treino mínimo". Sem check-in retroativo, sem editar e sem apagar.
- Foto do check-in: bucket privado `checkins`, caminho `{group_id}/{user_id}/{uuid}.jpg`, compressão `opcoesCompressao('checkin')` (1280 px, 0,2 MB), limite do bucket 1 MB, só `image/jpeg`.
- Reações: emojis fixos `🔥 💪 👏 🥊 ❤️`. Só colegas reagem (o autor não reage ao próprio).
- Visual: tema escuro simples só com Tailwind. O acabamento fica para depois (pedido do Lucas).
- Nada de contestação, pausa, ofensiva, pontos ou push nesta fase.

## Review Focus
1. **Virada do dia em São Paulo:** um check-in às 23:59 pertence ao dia de hoje; um às 00:00 pertence a amanhã. Mesmo vale para a "próxima segunda" da rotina. Teste pgTAP de `public.hoje_sp()` na Task 1.
2. **Dois envios no mesmo dia** (toque duplo, duas abas): o segundo recebe "Você já fez check-in hoje" e a foto enviada à toa é apagada. Teste pgTAP na Task 2; tratamento na Task 4.
3. **Caminho de foto forjado:** RPC com foto de outra pessoa, de outro grupo ou de arquivo que não existe responde `foto_invalida`. Um membro de outro grupo não lê as fotos. Teste pgTAP na Task 2.
4. **Rotina trocada várias vezes na mesma semana, ou corrigida no dia em que foi criada:** só existe uma mudança pendente por pessoa. A correção da primeira rotina no mesmo dia vale na hora. Voltar à rotina vigente cancela a pendente. Teste pgTAP na Task 1.
5. **Membro removido:** deixa de ver o feed do grupo, mas continua vendo os próprios check-ins. Os check-ins antigos dele continuam no feed como "Ex-membro", sem quebrar a página. Teste pgTAP na Task 2; tratamento na Task 5.

---

### Task 1: Banco — rotinas

**Files:**
- Create: `supabase/migrations/20261204000100_rotinas.sql`
- Create: `supabase/tests/04_rotinas.test.sql`
- Modify: `src/lib/supabase/database.types.ts` (regerado), `src/lib/erros.ts`, `src/lib/erros.test.ts`

**Interfaces:**
- Consumes: `public.exigir_perfil()` e `public.meu_grupo_id()` (Fase 1).
- Produces:
  - `public.hoje_sp(p_agora timestamptz default now()) returns date`: `(p_agora at time zone 'America/Sao_Paulo')::date`. Stable, `grant execute` para `authenticated`.
  - `rotinas(id uuid pk default gen_random_uuid(), user_id uuid not null references auth.users, dias smallint[] not null, vale_a_partir_de date not null, criado_em timestamptz not null default now())`, `unique (user_id, vale_a_partir_de)`. Check: `cardinality(dias) between 2 and 6`, `dias <@ '{1,2,3,4,5,6,7}'` e array ordenado sem repetição.
  - RLS select em `rotinas`: `user_id = auth.uid()` ou `user_id` de membro ativo de `meu_grupo_id()`. A Fase 3 precisa das rotinas dos colegas.
  - `public.definir_rotina(p_dias smallint[]) returns public.rotinas`. Exige perfil. Ordena e remove repetidos; fora de 2..6 dias ou fora de 1..7 lança `rotina_invalida`. Escolhe o `vale_a_partir_de`:
    - sem nenhuma rotina, ou se todas as rotinas da pessoa começam hoje (correção no mesmo dia), vale `hoje_sp()`;
    - nos outros casos, vale a próxima segunda: `hoje + (8 - isodow(hoje))`.
    - Grava com `insert ... on conflict (user_id, vale_a_partir_de) do update set dias = excluded.dias`.
    - Se a data é a próxima segunda e os dias são iguais aos da rotina vigente, apaga a pendente e devolve a vigente.
  - Novos códigos em `erros.ts`: `rotina_invalida` → "Escolha de 2 a 6 dias de treino."

- [ ] **Step 1: Escrever `04_rotinas.test.sql`** com A e B no mesmo grupo e C fora, no padrão de `02_avatares.test.sql`. Asserções:
  - `hoje_sp('2026-12-07 02:59:59+00')` = `2026-12-06` e `hoje_sp('2026-12-07 03:00:00+00')` = `2026-12-07` (Review Focus 1).
  - A `definir_rotina('{4,2,3,3}')` → `dias = '{2,3,4}'`, `vale_a_partir_de = hoje_sp()`.
  - A muda no mesmo dia para `'{1,3,5}'` → continua 1 linha, com `dias '{1,3,5}'` e `vale_a_partir_de = hoje_sp()` (Review Focus 4).
  - Rotina antiga simulada (update direto como superusuário do `vale_a_partir_de` para 7 dias atrás) e A muda para `'{2,4}'` → nova linha com `extract(isodow from vale_a_partir_de) = 1` e `vale_a_partir_de > hoje_sp()`.
  - A muda de novo para `'{2,4,6}'` → ainda 2 linhas; a pendente tem `'{2,4,6}'` (Review Focus 4).
  - A muda para a vigente `'{1,3,5}'` → a pendente some; resta 1 linha (Review Focus 4).
  - `'{1}'`, `'{1,2,3,4,5,6,7}'` e `'{0,2}'` → `rotina_invalida`.
  - Usuário sem perfil → `perfil_incompleto`.
  - B lê a rotina de A; C lê 0 linhas.
  - Insert direto em `rotinas` como `authenticated` → negado (`42501`).
- [ ] **Step 2:** `npm run test:db`. Esperado: FAIL.
- [ ] **Step 3:** Escrever a migration. Rodar `npx supabase db reset` e `npm run test:db`. Esperado: PASS.
- [ ] **Step 4:** Adicionar o teste `mensagemDeErro({ message: 'rotina_invalida' })` → `'Escolha de 2 a 6 dias de treino.'`, implementar e rodar `npm test`. Esperado: PASS.
- [ ] **Step 5:** `npm run db:tipos`. Esperado: `rotinas`, `hoje_sp` e `definir_rotina` nos tipos.
- [ ] **Step 6:** Commit `feat(db): rotinas com mudança a partir da semana seguinte`.

### Task 2: Banco — check-ins, fotos e reações

**Files:**
- Create: `supabase/migrations/20261204000200_checkins.sql`
- Create: `supabase/tests/05_checkins.test.sql`
- Modify: `src/lib/supabase/database.types.ts` (regerado), `src/lib/erros.ts`, `src/lib/erros.test.ts`

**Interfaces:**
- Consumes: `hoje_sp()` e `rotinas` (Task 1), `meu_grupo_id()` e `exigir_perfil()` (Fase 1).
- Produces:
  - `checkins(id uuid pk default gen_random_uuid(), user_id uuid not null references auth.users, group_id uuid not null references public.groups, criado_em timestamptz not null default now(), data_local date not null, modalidade text not null check in ('musculacao','boxe','outra'), comentario text check (comentario is null or char_length(comentario) between 1 and 280), foto_path text not null, minimo boolean not null default false)`. Também `unique (user_id, data_local)` e índice `(group_id, criado_em desc)`.
  - `reacoes(checkin_id uuid references public.checkins on delete cascade, user_id uuid references auth.users, emoji text not null check in ('🔥','💪','👏','🥊','❤️'), criado_em timestamptz not null default now(), primary key (checkin_id, user_id, emoji))`.
  - RLS select:
    - `checkins`: `group_id = meu_grupo_id()` ou `user_id = auth.uid()`.
    - `reacoes`: o check-in é visível pela regra de `checkins` (subquery em `public.checkins`).
  - Bucket privado `checkins` (1 MB, `image/jpeg`). Políticas em `storage.objects`:
    - insert quando `foldername[1] = meu_grupo_id()::text` e `foldername[2] = auth.uid()::text`;
    - select quando `foldername[1] = meu_grupo_id()::text` ou `foldername[2] = auth.uid()::text`;
    - delete na própria pasta só se nenhum check-in usa o arquivo. Serve para limpar a foto de um envio que falhou.
  - `public.fazer_checkin(p_modalidade text, p_comentario text, p_foto_path text, p_minimo boolean) returns public.checkins`. Validações:
    - perfil;
    - grupo, senão `sem_grupo`;
    - rotina com `vale_a_partir_de <= hoje_sp()`, senão `sem_rotina`;
    - modalidade, senão `modalidade_invalida`;
    - comentário depois de `btrim` (vazio vira null; mais de 280 lança `comentario_invalido`);
    - `p_foto_path` no formato `{meu_grupo}/{eu}/{uuid}.jpg` e existente em `storage.objects` do bucket `checkins`, senão `foto_invalida`;
    - grava `data_local = hoje_sp()`; violação do único vira `ja_fez_checkin`.
  - `public.alternar_reacao(p_checkin_id uuid, p_emoji text) returns boolean`: devolve true se adicionou e false se removeu. Lança:
    - `checkin_invalido` se o check-in não é do meu grupo;
    - `checkin_proprio` se é meu;
    - `emoji_invalido` se o emoji não está na lista.
  - Novos códigos em `erros.ts`:
    - `sem_rotina` → "Defina sua rotina de treino primeiro."
    - `ja_fez_checkin` → "Você já fez check-in hoje."
    - `foto_invalida` → "Não foi possível usar essa foto. Tente de novo."
    - `modalidade_invalida` → "Escolha uma modalidade."
    - `comentario_invalido` → "O comentário pode ter até 280 caracteres."
    - `checkin_invalido` → "Esse check-in não está mais disponível."
    - `checkin_proprio` → "Você não pode reagir ao próprio check-in."
    - `emoji_invalido` → "Reação inválida."

- [ ] **Step 1: Escrever `05_checkins.test.sql`.** Preparação: A e B no grupo G1, C no grupo G2, todos com rotina. Para simular o upload, inserir objetos em `storage.objects`. Asserções:
  - A `fazer_checkin('boxe', '  treino bom  ', '<G1>/<A>/<uuid>.jpg', false)` → `data_local = hoje_sp()` e `comentario = 'treino bom'`.
  - A de novo no mesmo dia → `ja_fez_checkin` (Review Focus 2).
  - Usuário com grupo e sem rotina → `sem_rotina`; sem grupo → `sem_grupo`.
  - Caminho de B, caminho de G2, caminho sem `.jpg` e arquivo não enviado → `foto_invalida` (Review Focus 3).
  - `'corrida'` → `modalidade_invalida`; 281 caracteres → `comentario_invalido`; `'   '` grava `null`.
  - B vê o check-in de A; C vê 0 check-ins e 0 objetos de G1 (Review Focus 3).
  - C tenta enviar arquivo em `<G1>/<C>/x.jpg` → negado (`42501`).
  - B `alternar_reacao(check-in de A, '🔥')` → true, e chamado de novo → false (0 linhas).
  - A reage ao próprio → `checkin_proprio`; `'😀'` → `emoji_invalido`; C reage → `checkin_invalido`.
  - A remove B do grupo. B passa a ver 0 check-ins de A e continua vendo o próprio. A continua vendo o check-in de B (Review Focus 5).
  - Insert direto em `checkins` e `reacoes` como `authenticated` → negado.
- [ ] **Step 2:** `npm run test:db`. Esperado: FAIL.
- [ ] **Step 3:** Escrever a migration. Rodar `npx supabase db reset` e `npm run test:db`. Esperado: PASS (inclusive os testes da Fase 1).
- [ ] **Step 4:** Testes de `erros.ts` para `ja_fez_checkin` e `checkin_proprio`; implementar os oito códigos; `npm test`. Esperado: PASS.
- [ ] **Step 5:** `npm run db:tipos`.
- [ ] **Step 6:** Commit `feat(db): check-ins com foto, um por dia, e reações`.

### Task 3: Tela da rotina e rotina obrigatória

**Files:**
- Create: `src/lib/rotina.ts`, `src/lib/rotina.test.ts`, `src/lib/rotina-servidor.ts`
- Create: `src/lib/datas.ts`, `src/lib/datas.test.ts`
- Create: `src/app/rotina/page.tsx`, `src/app/rotina/acoes.ts`, `src/app/rotina/formulario.tsx`
- Modify: `src/lib/roteamento.ts`, `src/lib/roteamento.test.ts`, `src/lib/grupo.ts` (`carregarAcesso` passa a buscar a rotina)

**Interfaces:**
- Consumes: RPC `definir_rotina`, tabela `rotinas` (Task 1), `exigirAcesso` e `destinoAposAcao`.
- Produces:
  - `rotina.ts` (sem import de servidor):
    - `DIAS_SEMANA: readonly { valor: 1..7; curto: 'Seg'|'Ter'|'Qua'|'Qui'|'Sex'|'Sáb'|'Dom' }[]`;
    - `validarDias(dias: number[]): number[] | null` (ordena, remove repetidos, 2..6 dias em 1..7);
    - `descreverDias(dias: number[]): string`.
  - `buscarMinhaRotina(): Promise<{ vigente: Rotina | null; pendente: Rotina | null }>` em `rotina-servidor.ts`, com `type Rotina = Tables<'rotinas'>`. Vigente é a de maior `vale_a_partir_de` menor ou igual a hoje em São Paulo; pendente é a de data futura.
  - `datas.ts`:
    - `dataLocalSP(agora: Date): string` (`YYYY-MM-DD`);
    - `formatarDia(dataIso: string): string` (`'2026-12-07'` → `'seg, 07/12'`);
    - `formatarMomento(iso: string, agora: Date): string` ("Hoje às 07:42", "Ontem às 19:10" ou "05/12 às 08:00", tudo no horário de São Paulo).
  - `EstadoAcesso` ganha `temRotina: boolean`. Em `destinoObrigatorio`, depois do grupo: com grupo, sem rotina e fora de `/rotina`, `/perfil`, `/grupo` e `/convite/*` → `/rotina?proximo=<caminho>`.
  - Server action `salvarRotina(estadoAnterior, formData)` (`useActionState`). Lê `dias` (vários valores), valida com `validarDias`, chama `definir_rotina` e redireciona para `destinoAposAcao(caminhoSeguro(proximo))`.

- [ ] **Step 1: Testes.**
  - `validarDias([4,2,3,3])` → `[2,3,4]`; `[1]`, `[1,2,3,4,5,6,7]` e `[0,2]` → `null`.
  - `descreverDias([2,3,4])` → `'Ter, Qua e Qui'`; `descreverDias([6,7])` → `'Sáb e Dom'`.
  - `dataLocalSP(new Date('2026-12-07T02:59:59Z'))` → `'2026-12-06'`; `'...T03:00:00Z'` → `'2026-12-07'` (Review Focus 1).
  - `formatarDia('2026-12-07')` → `'seg, 07/12'`.
  - `formatarMomento('2026-12-07T10:42:00Z', new Date('2026-12-07T15:00:00Z'))` → `'Hoje às 07:42'`; com agora no dia seguinte → `'Ontem às 07:42'`; três dias depois → `'07/12 às 07:42'`.
  - Roteamento: com grupo e sem rotina em `/` → `/rotina?proximo=%2F`; o mesmo em `/perfil` → `null`; com rotina em `/` → `null`. Os testes antigos passam `temRotina: true`.
- [ ] **Step 2:** `npm test`. Esperado: FAIL.
- [ ] **Step 3:** Implementar `rotina.ts`, `datas.ts` e a mudança em `roteamento.ts`. `npm test`. Esperado: PASS.
- [ ] **Step 4: Tela `/rotina`.**
  - Título "Sua rotina de treino" e 7 botões de dia (Seg a Dom, com `aria-pressed`).
  - Contador "Meta semanal: N dias", com Salvar desabilitado fora de 2..6.
  - Aviso "Fim de semana é opcional: marque só se pretende treinar."
  - Com rotina vigente, mostra "Sua rotina: Ter, Qua e Qui" e "Mudanças valem a partir da próxima segunda".
  - Com pendente, mostra "A partir de seg, 14/12: Seg, Qua e Sex".
  - A primeira vez é o passo seguinte ao grupo no cadastro.
- [ ] **Step 5:** Em `/perfil`, adicionar o link "Minha rotina".
- [ ] **Step 6:** Manual: usuário novo vai de login → perfil → grupo → `/rotina` → `/`. Uma segunda mudança aparece como pendente. Rodar `npm run lint && npm run typecheck && npm test && npm run build`.
- [ ] **Step 7:** Commit `feat: tela de rotina de treino`.

### Task 4: Check-in com foto

**Files:**
- Create: `src/lib/checkin.ts`, `src/lib/checkin.test.ts`, `src/lib/checkin-servidor.ts`
- Create: `src/app/checkin/page.tsx`, `src/app/checkin/acoes.ts`, `src/app/checkin/formulario.tsx`
- Modify: `src/app/page.tsx` (botão de check-in e links), `src/lib/modalidades.ts` (se precisar exportar algo)

**Interfaces:**
- Consumes: RPC `fazer_checkin` (Task 2), `comprimirImagem(arquivo, 'checkin')`, `criarClienteNavegador`, `MODALIDADES`, `dataLocalSP`.
- Produces:
  - `checkin.ts` (sem import de servidor):
    - `caminhoFotoCheckin(groupId: string, userId: string, uuid: string): string`;
    - `fotoCheckinValida(path: string, groupId: string, userId: string): boolean`;
    - `validarComentario(s: string): { valor: string | null } | null` (aparado; vazio vira `{ valor: null }`; mais de 280 vira `null`).
  - `buscarCheckinDeHoje(): Promise<Checkin | null>` em `checkin-servidor.ts`, com `type Checkin = Tables<'checkins'>`. Busca pelo `data_local` de hoje em São Paulo.
  - Server action `registrarCheckin(estadoAnterior, formData)`. Valida tudo de novo no servidor, chama `fazer_checkin` e redireciona para `destinoAposAcao('/feed')`. Com erro, devolve `{ erro }`.

- [ ] **Step 1: Testes.**
  - `caminhoFotoCheckin('g','u','x')` → `'g/u/x.jpg'`.
  - `fotoCheckinValida` aceita `'<g>/<u>/<uuid>.jpg'` e recusa outro usuário, outro grupo, `../` e uuid inválido.
  - `validarComentario('  oi  ')` → `{ valor: 'oi' }`; `'   '` → `{ valor: null }`; 281 caracteres → `null`.
- [ ] **Step 2:** `npm test`. Esperado: FAIL. Implementar `checkin.ts`. `npm test`. Esperado: PASS.
- [ ] **Step 3: Tela `/checkin`**, protegida por `exigirAcesso('/checkin')`.
  - Se já fez check-in hoje, mostra "Você já fez check-in hoje 💪" e um link para o feed.
  - Senão, mostra o formulário:
    - foto obrigatória (`accept="image/*"`) com prévia;
    - 3 botões de modalidade, com a do perfil já marcada;
    - comentário (`textarea`, `maxLength={280}`, com contador);
    - caixa "Treino mínimo (hoje foi o possível)";
    - botão "Fazer check-in", desabilitado enquanto envia.
- [ ] **Step 4: Envio no navegador**, no mesmo padrão do `FormularioPerfil`: comprimir, subir em `caminhoFotoCheckin(grupo, eu, crypto.randomUUID())` e chamar a action com o `foto_path`.
  - Se a compressão falhar, mostra "Não foi possível usar essa foto. Tente outra." e não envia.
  - Se a action devolver erro depois do upload, apaga o arquivo enviado (`storage.from('checkins').remove([caminho])`) e mostra o erro (Review Focus 2).
- [ ] **Step 5: Início (`/`).** Botão grande "Fazer check-in" ou o texto "Check-in de hoje feito ✓", mais os links "Feed do grupo" e "Minha rotina". O resto do início provisório continua igual; o início de verdade é da Fase 3.
- [ ] **Step 6:** Manual no celular pela rede local, com foto da câmera e da galeria. Um segundo check-in no mesmo dia aparece como já feito. Rodar `npm run lint && npm run typecheck && npm test && npm run build`.
- [ ] **Step 7:** Commit `feat: check-in diário com foto`.

### Task 5: Feed do grupo com reações

**Files:**
- Create: `src/lib/reacoes.ts`, `src/lib/reacoes.test.ts`
- Create: `src/lib/feed.ts`
- Create: `src/app/feed/page.tsx`, `src/app/feed/acoes.ts`, `src/app/feed/reacoes.tsx`

**Interfaces:**
- Consumes: tabelas `checkins` e `reacoes`, RPC `alternar_reacao` (Task 2), `buscarMeuGrupo`, `urlFoto`, `formatarMomento`, `MODALIDADES`.
- Produces:
  - `reacoes.ts` (sem import de servidor):
    - `EMOJIS = ['🔥','💪','👏','🥊','❤️'] as const`, com `type Emoji`;
    - `resumirReacoes(reacoes: { emoji: string; user_id: string }[], meuId: string): { emoji: Emoji; total: number; minha: boolean }[]`, sempre com os 5 emojis na ordem de `EMOJIS`.
  - `buscarFeed(antes?: string): Promise<ItemFeed[]>` em `feed.ts`. Traz até 20 check-ins do meu grupo com `criado_em < antes`, do mais novo ao mais antigo. `ItemFeed` = check-in + `autor: { nome: string; fotoUrl: string | null } | null` (null = ex-membro) + `fotoUrl: string | null` (`createSignedUrls` do bucket `checkins`, 1h, em lote) + `reacoes` resumidas + `meu: boolean`.
  - Server action `alternarReacao(checkinId: string, emoji: string): Promise<{ erro: string | null }>` com `revalidatePath('/feed')`.

- [ ] **Step 1: Testes.**
  - `resumirReacoes([{emoji:'🔥',user_id:'a'},{emoji:'🔥',user_id:'b'},{emoji:'💪',user_id:'a'}], 'a')` → `🔥 {total 2, minha true}`, `💪 {total 1, minha true}` e os outros com `total 0, minha false`, na ordem de `EMOJIS`.
  - Emoji fora da lista é ignorado.
- [ ] **Step 2:** `npm test`. Esperado: FAIL. Implementar `reacoes.ts`. `npm test`. Esperado: PASS.
- [ ] **Step 3: Tela `/feed`**, protegida por `exigirAcesso('/feed')`. Cada cartão mostra:
  - avatar e nome do autor (ou "Ex-membro", Review Focus 5);
  - `formatarMomento`;
  - modalidade, com o selo "Treino mínimo" quando marcado;
  - foto (`loading="lazy"`) e comentário;
  - fileira de reações.
  - Sem check-ins: "Nenhum check-in ainda. Que tal ser o primeiro?" com link para `/checkin`.
  - "Ver mais" via `?antes=<criado_em do último>`.
- [ ] **Step 4: Reações** (componente cliente). Cada emoji é um botão com o total e destaque quando é meu. A contagem muda na hora com `useOptimistic` e volta se der erro. Nos meus check-ins os botões só mostram os totais, sem ação.
- [ ] **Step 5:** Manual com dois navegadores: B reage ao check-in de A e A vê a contagem ao recarregar. A não consegue reagir ao próprio. Rodar `npm run lint && npm run typecheck && npm test && npm run build`.
- [ ] **Step 6:** Commit `feat: feed do grupo com reações`.

### Task 6: Fechamento da fase

**Files:**
- Modify: `README.md` (seção curta "O que já funciona")

- [ ] **Step 1:** Verificação completa: `npm run lint && npm run typecheck && npm test && npm run test:db && npm run build`. Esperado: tudo verde.
- [ ] **Step 2:** Verificação no navegador (dev e `next start`) com dois usuários: rotina, check-in, check-in repetido, feed, reação, membro removido.
- [ ] **Step 3:** Commit do README.
- [ ] **Step 4:** Com o OK do Lucas: aplicar as migrations no Supabase da nuvem (`npx supabase db push --remote --dry-run` e depois sem `--dry-run`), juntar na `main` e conferir o site publicado.
- [ ] **Step 5:** Entregar o roteiro de teste no celular e esperar a liberação da Fase 3.
