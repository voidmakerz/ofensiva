# Ofensiva — documento de design (v1)

Data: 2026-12-03 · Status: aguardando aprovação

Origem: `prompt-app-ofensiva.md` (documento do Lucas) + decisões tomadas na conversa.
Onde estiver escrito **[decisão do Claude]**, foi uma escolha minha que pode ser corrigida.

## 1. Intenção

Um grupo de amigos vai começar a treinar (musculação, boxe e outros). O app existe para que
**ninguém desista**, principalmente nos dias de desânimo. Para isso ele junta ofensiva (streak),
recompensas e apoio do grupo, respeitando que **cada pessoa tem rotina e compromissos diferentes**.

### Objetivos
- Cada pessoa define a própria rotina de treino e é cobrada só por ela.
- A ofensiva semanal é tolerante: escudo, pausa e retorno evitam que um imprevisto destrua meses de esforço.
- O grupo se ajuda: a ofensiva do grupo depende de todos, e o "Tô desanimado" chama os colegas para intervir.
- O app é honesto: 1 check-in por dia, com foto, data e hora do servidor e contestação pelos colegas.

### Não objetivos (fora da v1)
Publicação em loja de aplicativos, integração com relógio ou GPS, vários grupos por pessoa,
pagamentos e lembretes agendados de treino.

### Antiobjetivos (seria um fracasso mesmo funcionando)
- Mensagens que humilhem ou exponham quem falhou.
- Qualquer coisa que exija plano pago.
- Regras que dependam só da tela e possam ser burladas.
- Cobrança rígida que ignore a vida real das pessoas.

## 2. Restrições
- PWA, celular primeiro (Android e iPhone). Tudo em português do Brasil.
- Next.js + TypeScript + Tailwind CSS · Supabase (Auth, Postgres, Storage) · Vercel · GitHub.
- **Apenas planos gratuitos.** Avisar antes de qualquer coisa que exija pagamento.
- Segredos só em `.env.local` (fora do git), com um `.env.example` versionado.
- Fuso único: `America/Sao_Paulo`. A semana vai de segunda a domingo.
- A documentação atual de cada biblioteca e serviço é conferida antes do uso.

## 3. Abordagens consideradas

| Abordagem | Como funciona | Trade-off |
|---|---|---|
| **A. Rotina flexível (escolhida)** | A rotina define a meta semanal (nº de dias) e as recomendações; um treino em qualquer dia conta | Tolera imprevistos; mantém escudo, pausa e retorno semanais |
| B. Rotina rígida | Só vale o check-in no dia marcado | Mais disciplinador, mas um imprevisto quebra a semana mesmo com reposição |

Escolhida pelo Lucas: **A**, porque cada pessoa tem uma vida e compromissos diferentes.

Arquitetura (escolha delegada ao Claude): **o estado é calculado a partir do histórico, não gravado.**
Ofensiva, escudos, pontos e ofensiva do grupo saem de um módulo de funções puras executado no
servidor a cada leitura. Alternativa descartada: gravar contadores e atualizar por cron. Ela
exigiria job agendado e tornaria a contestação (que muda o passado) difícil de recalcular.

## 4. Regras de negócio

### 4.1 Semana, rotina e meta
- Semana: segunda 00:00 a domingo 23:59:59 (America/Sao_Paulo).
- **Rotina:** cada pessoa marca os dias da semana em que pretende treinar (ex.: ter, qua, qui).
  Pode incluir sábado e domingo se quiser; o fim de semana nunca é obrigatório.
- **Meta semanal = nº de dias da rotina**, de 2 a 6.
- Mudança de rotina vale a partir da semana seguinte. Todo o histórico de rotinas é guardado.
- **Primeira semana:** começa no dia em que a pessoa entra no grupo e define a rotina (a primeira
  rotina vale a partir desse dia; as seguintes, a partir da segunda-feira seguinte). Nela, a
  meta é o nº de dias da rotina entre o dia de entrada e domingo, inclusive. Se der 0, a semana é
  ignorada e a contagem começa na segunda seguinte. Se der 1, a meta dessa semana é 1 (exceção
  ao mínimo de 2). **[decisão do Claude]**
- Qualquer check-in válido na semana conta para a meta, em dia de rotina ou não (reposição) e
  inclusive no fim de semana.

### 4.2 Check-in
- Foto obrigatória, modalidade (pré-preenchida com a principal do perfil), comentário opcional e
  marcação "treino mínimo".
- Data e hora vêm do servidor (`now()` no Postgres). Não existe check-in retroativo.
- **1 check-in por pessoa por dia**, garantido por índice único `(user_id, data_local)`. Um
  check-in contestado não libera um novo no mesmo dia.
- O treino mínimo vale como treino normal.
- Os colegas podem reagir (emojis) e contestar.

### 4.3 Contestação
- Qualquer outro membro pode contestar em até 48h após o check-in, uma vez por check-in. O autor
  não contesta o próprio.
- O check-in deixa de valer quando **mais da metade dos outros membros** contesta. A base são os
  membros ativos no momento do check-in, sem contar o autor. **[decisão do Claude]**
- Quem está sozinho no grupo não pode ser contestado.
- **Semana provisória:** uma semana só é considerada fechada na terça-feira seguinte às 23:59,
  quando acaba a janela de contestação do domingo. Até lá a tela mostra o resultado como provisório.

### 4.4 Ofensiva individual (em semanas)
Processada semana a semana, em ordem, a partir da primeira semana da pessoa:

1. **Semana pausada:** ignorada. Não soma, não zera e não conta para escudo nem retorno.
2. **Meta cumprida** (válidos ≥ meta): ofensiva +1; contador de escudo +1.
   - Se o contador chega a 4: ganha 1 escudo (máximo 2 guardados) e o contador zera, mesmo que
     os escudos já estejam no máximo.
   - **Retorno:** se a semana anterior (sem contar pausadas) foi uma perda que zerou uma ofensiva
     de N ≥ 2, e o último retorno foi há 12 semanas de calendário ou mais, a ofensiva passa a ser
     `floor(N/2) + 1` em vez de 1.
3. **Meta não cumprida:**
   - Com escudo e ofensiva > 0: consome 1 escudo, a ofensiva se mantém e o contador de escudo
     não muda.
   - Sem escudo, ou com ofensiva 0: a ofensiva vai a 0 e o contador de escudo zera. Os escudos
     guardados continuam. **[decisão do Claude]**
- A semana atual entra como parcial: mostra o progresso, mas só é aplicada quando terminar.

### 4.5 Pausa
- Decisão individual, sem aprovação de ninguém e sem precisar informar motivo.
- Pode marcar a semana atual ou futuras. Pode cancelar enquanto a semana não terminou.
- No máximo 4 pausas por ano. Conta o ano do domingo da semana.

### 4.6 Ofensiva do grupo
- **Participantes** de uma semana: membros com meta > 0 naquela semana e não pausados. Isso
  inclui quem está na primeira semana parcial.
- A semana conta se pelo menos `max(1, floor(0,8 × participantes))` cumprirem a própria meta.
- Se contar: +1. Se não: volta a 0. Semana sem participantes é ignorada.

### 4.7 Pontos e ranking
- Pontos da semana = `round(min(válidos, meta) / meta × 100)`. Treinar além da meta não dá
  ponto extra. Semana pausada vale 0.
- Ranking mensal: soma das semanas cujo domingo cai no mês. A semana atual aparece à parte, como
  parcial.

### 4.8 Medalhas e recompensas
- **Medalhas automáticas:** 1º check-in e ofensiva de 2, 4, 8, 12, 26 e 52 semanas. As de
  ofensiva são liberadas quando a semana termina, mesmo que ainda esteja provisória. Ficam
  gravadas ao serem liberadas e não são retiradas, mesmo que uma contestação reduza a ofensiva.
- **Recompensas individuais:** cada pessoa cadastra as suas (ex.: "8 semanas = tênis novo"),
  com gatilho "ofensiva individual de N semanas". Cada uma libera uma vez; o app avisa e permite
  marcar como cumprida. São visíveis só para a dona ou o dono. **[decisão do Claude]**
- O app não movimenta dinheiro.

### 4.9 "Tô desanimado"
- Cria um pedido de força que fica 24h no topo da tela inicial dos colegas. Cada pessoa tem no
  máximo 1 pedido ativo.
- Os colegas recebem uma **notificação push** e são chamados a responder com uma mensagem curta
  (até 140 caracteres). Quem pediu recebe push a cada resposta.
- Oferece compartilhar no WhatsApp: link `wa.me` com texto pronto e o link do app.
- Sugere o treino mínimo da modalidade da pessoa.

### 4.10 Recomendações complementares
Conteúdo fixo dentro do app, sem IA e sem custo:
- **Dia de rotina sem check-in:** "hoje é dia de treino" + sugestão de treino mínimo.
- **Dia fora da rotina:** dica de descanso ativo (alongamento, caminhada, sono, hidratação).
- **Meta cumprida:** comemoração e lembrete de que o descanso faz parte.

Os textos são gerais, sem prescrição médica.

## 5. Telas
1. **Início:** minha semana (ex.: "2 de 3", com os dias da rotina marcados), ofensiva, escudos,
   ofensiva do grupo, botão grande de check-in, botão "Tô desanimado", pedidos de força dos
   colegas no topo e recomendação do dia.
2. **Feed:** check-ins do grupo com foto, reações e contestação.
3. **Ranking:** mensal e semana atual.
4. **Recompensas:** minhas medalhas e minhas recompensas.
5. **Perfil e grupo:** rotina, pausa, convite, ativar notificações e configurações do admin.

Visual escuro, simples e animado na medida certa, com comemoração ao cumprir a meta.

O visual com o mascote Jab foi aprovado. Toda tela nova segue `docs/padrao-visual.md`.

Fase 5, uso diário (aprovado em dezembro de 2026):
- O autor edita a modalidade, o comentário e o treino mínimo de um check-in. A foto não muda.
- O autor apaga um check-in a qualquer momento, e a foto sai junto. Ofensiva, pontos e ranking são
  recalculados. Se o check-in apagado tinha contestação, não dá para fazer outro naquele dia.
- No feed, a foto abre em tela cheia. O nome de cada membro, no feed e no ranking, abre o perfil dele,
  com a ofensiva, os escudos, os pontos do mês e os últimos check-ins.
- A tela inicial mostra como instalar o app, até ele ser instalado ou a pessoa dispensar o aviso.
- Qualquer pessoa exclui a própria conta no Perfil. Isso apaga o perfil, os check-ins com as fotos,
  as reações e as recompensas. O admin precisa transferir o cargo antes, se houver outros membros.

## 6. Arquitetura

- **Next.js (App Router) + TypeScript + Tailwind.** Usa a versão estável atual, conferida na fase 1.
- **Login:** Supabase Auth com **código de 6 dígitos por e-mail**. **[decisão do Claude]** O link
  mágico, no iPhone, abre o Safari e não o app instalado, então a sessão não chegaria ao PWA.
  Com o código, a pessoa digita dentro do próprio app.
- **Servidor como fonte da verdade:**
  - RLS em todas as tabelas: só membros leem os dados do próprio grupo.
  - Escritas com regra passam por funções SQL (`security definer`): entrar no grupo pelo código,
    check-in, contestar, pausar e pedir força. Elas validam data, limites e permissões.
- **Módulo de regras** em `src/lib/regras/`: funções puras em TypeScript, sem acesso a banco ou
  relógio. A data "agora" é recebida como parâmetro. Testado com Vitest.
- **Fotos:** comprimidas no celular (lado maior ~1280px, JPEG ~200 KB) e enviadas ao bucket
  privado `checkins`, no caminho `{group_id}/{user_id}/{uuid}.jpg`. Exibidas com URL assinada de
  curta duração. As políticas do Storage limitam leitura aos membros e escrita à própria pasta.
- **Push:** Web Push padrão com chaves VAPID e service worker próprio. O envio sai de uma rota do
  Next.js no servidor quando há pedido de força ou resposta. É gratuito. No iPhone só funciona com
  o app instalado na tela inicial (iOS 16.4+); a tela de perfil explica isso.
- **PWA:** manifest, ícones e service worker (instalação + push).
- **Deploy:** Vercel (plano Hobby) ligada ao repositório **privado** no GitHub. Cada push gera um
  link de teste, o que permite testar no celular desde a fase 1. **[decisão do Claude]**
- **Limites do plano gratuito a confirmar na documentação atual:** envio de e-mails do Supabase
  (pode exigir SMTP gratuito, como o Resend), pausa do projeto Supabase por inatividade, cota de
  Storage.

## 7. Modelo de dados

Todas as tabelas no schema `public`, com RLS ligada.

| Tabela | Campos | Observações |
|---|---|---|
| `profiles` | `id` (= auth.users), `nome`, `foto_path`, `modalidade` (musculacao/boxe/outra), `criado_em` | |
| `groups` | `id`, `nome`, `codigo_convite` (único), `criado_por`, `criado_em` | |
| `group_members` | `group_id`, `user_id`, `papel` (admin/membro), `entrou_em`, `saiu_em` | Único ativo por `user_id` (v1: um grupo) |
| `rotinas` | `id`, `user_id`, `dias` (smallint[], 1=seg…7=dom), `vale_a_partir_de` (date), `criado_em` | Histórico; 2 a 6 dias |
| `checkins` | `id`, `user_id`, `group_id`, `criado_em`, `data_local`, `modalidade`, `comentario`, `foto_path`, `minimo` | Único `(user_id, data_local)`; data definida no servidor |
| `reacoes` | `checkin_id`, `user_id`, `emoji`, `criado_em` | PK `(checkin_id, user_id, emoji)` |
| `contestacoes` | `checkin_id`, `user_id`, `criado_em` | PK `(checkin_id, user_id)`; ≤ 48h; não o autor |
| `pausas` | `id`, `user_id`, `semana` (segunda), `criado_em`, `cancelada_em` | ≤ 4 ativas por ano |
| `pedidos_forca` | `id`, `user_id`, `group_id`, `criado_em`, `expira_em` | 1 ativo por pessoa |
| `respostas_forca` | `id`, `pedido_id`, `user_id`, `texto` (≤ 140), `criado_em` | |
| `recompensas` | `id`, `user_id`, `titulo`, `semanas_gatilho`, `criado_em`, `liberada_em`, `cumprida_em` | Só a dona ou o dono lê |
| `medalhas` | `user_id`, `codigo`, `liberada_em` | PK `(user_id, codigo)` |
| `push_inscricoes` | `id`, `user_id`, `endpoint` (único), `p256dh`, `auth`, `criado_em` | Só a dona ou o dono lê |

Não são gravados (calculados pelo módulo de regras): ofensiva individual, escudos, contador de
escudo, retorno, pontos, ofensiva do grupo e ranking. Medalhas e liberação de recompensas são
gravadas de forma idempotente quando o cálculo as detecta.

## 8. Testes
- Módulo de regras (Vitest), escrito com os testes primeiro. Cobre: virada de semana, mês e ano;
  fuso (23:59 × 00:00 em São Paulo); primeira semana parcial; reposição fora da rotina; fim de
  semana; escudo (ganho, máximo, uso, contador); pausa (atual, futura, limite anual); retorno
  (N ≥ 2, janela de 12 semanas); contestação que anula check-in e muda o passado; ofensiva do
  grupo com 1, 2, 5 participantes; pontos e ranking.
- Funções SQL: testes de regra (limite diário, 48h, permissões) rodados contra o Supabase local
  ou de desenvolvimento.
- Cada fase termina com testes + build + roteiro de teste manual.

## 9. Fases
1. Estrutura do projeto, GitHub, Supabase, login por código, perfil, grupo e convite.
2. Rotina, check-in com foto e feed com reações.
3. Módulo de regras com testes, tela inicial e recomendações.
4. Ranking, medalhas, recompensas individuais, contestação, pausa, "Tô desanimado" e push.
5. Instalação como PWA, revisão de segurança, deploy final e README.

## 10. Contas que o Lucas vai criar (com passo a passo na hora)
GitHub (se ainda não tiver), Supabase, Vercel e, se o limite de e-mails exigir, Resend.

## 11. Gestão do grupo (aprovado)
- Qualquer membro pode sair do grupo. O admin só sai depois de transferir o cargo, a não ser que
  seja o último membro.
- O admin pode remover um membro e gerar um novo código de convite; o código antigo deixa de valer.
- O admin pode transferir o cargo para outro membro.
- O admin pode mudar o nome do grupo (de 1 a 40 caracteres).
- Quem sai ou é removido tem `saiu_em` preenchido. O histórico fica guardado e a pessoa deixa de
  participar dos cálculos do grupo a partir da semana seguinte.

## 12. Deixado para quem implementa
Layout e animações, textos das dicas e do treino mínimo, lista de emojis de reação, biblioteca de
datas e de compressão (após conferir a documentação), estrutura de pastas.
