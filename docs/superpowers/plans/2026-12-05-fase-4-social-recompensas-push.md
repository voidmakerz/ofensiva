# Fase 4 — contestação, pausa, ranking, medalhas, recompensas, "Tô desanimado" e push

Fluxo: ECC `orch-add-feature` (tamanho **grande**: segue o documento de design, tem 7 tabelas novas, uma dependência nova (`web-push`) e duas chaves secretas novas).
Fases do fluxo: pesquisa → plano (**trava 1**) → testes primeiro → revisão → commits (**trava 2**).
Branch: `fase-4`. Nada vai para a nuvem nem para a `main` sem o OK do Lucas.

Spec: `docs/superpowers/specs/2026-12-03-ofensiva-design.md`, seções 4.3, 4.5, 4.7, 4.8, 4.9, 5 e 7.
Pendências que entram: `fase-3-pendencias` (semanas sem grupo; ligar pausa e contestação) e, da Fase 2, o `aria-label` dos emojis de reação no feed. Esta última fica a uma linha da contestação, que mexe no mesmo cartão.

## Divisão em dois blocos

A fase é grande demais para revisar de uma vez. Por isso ela vai em dois blocos. Cada bloco termina com testes, build, revisão e a **trava 2**, ou seja, commits só com o seu OK.

- **Bloco A — regras com dados reais:** contestação, pausa, semanas sem grupo, ranking, medalhas e recompensas.
- **Bloco B — apoio do grupo:** "Tô desanimado", respostas, compartilhar no WhatsApp e notificações push.

Você escolhe se publica depois do bloco A ou só no fim.

## Decisões que preciso que você aprove

| # | Decisão | Por quê | Custo se estiver errada |
|---|---|---|---|
| D1 | **Semanas sem grupo contam como pausadas.** Valem as semanas em que a pessoa não esteve em grupo nenhum (saiu de um e ainda não entrou em outro). Elas não somam, não zeram e não gastam as 4 pausas do ano. | Sem grupo não dá para fazer check-in. Cobrar essas semanas seria a "cobrança rígida que ignora a vida real" que o documento quer evitar. | Baixo: é uma linha no cálculo. |
| D2 | Só contesta quem **já era do grupo na hora do check-in** e continua nele. A base da contestação é guardada no check-in quando ele é feito, numa coluna nova, `base_contestacao`. | O documento define a base como "membros ativos no momento do check-in". Guardar o número evita recalcular com horários e deixa a regra no banco. | Baixo. |
| D3 | Quem pode contestar vê no feed um botão "Contestar", que pede confirmação e só aparece nas primeiras 48h. O check-in anulado aparece no feed com a marca **"Não vale"**. Os contadores de contestação não mostram quem contestou. | O documento proíbe mensagens que humilhem ou exponham quem falhou. Mostrar quem contestou criaria atrito no grupo. | Baixo. |
| D4 | **Medalhas e liberação de recompensas são gravadas pelo servidor**, com a chave secreta do Supabase (`SUPABASE_SECRET_KEY`). A pessoa não tem permissão de gravar nas tabelas. | O documento diz que regras não podem depender da tela e ser burladas. A mesma chave é necessária para o push (ler as inscrições dos colegas). | É mais uma chave secreta para você cadastrar na Vercel (passo a passo na hora). |
| D5 | Uma recompensa libera quando a ofensiva atual chega a N semanas. Se já estiver em N ou mais na hora do cadastro, ela libera na hora. | É a leitura direta de "gatilho: ofensiva individual de N semanas". | Baixo: dá para exigir semanas novas depois. |
| D6 | **Ranking** numa tela `/ranking`, com o mês atual e a semana atual. Mostra só quem está no grupo. Os pontos de cada pessoa usam os check-ins feitos neste grupo. | O documento fala em ranking mensal e semana atual. Check-ins feitos em outro grupo não são visíveis. | Baixo. |
| D7 | Pausa, notificações e a explicação do iPhone ficam no `/perfil`. Medalhas e recompensas ficam em `/recompensas`. Na tela inicial entram os links para Ranking e Recompensas. | É a lista de telas da seção 5. | Nenhum. |
| D8 | **Um `manifest` mínimo entra já na Fase 4** (nome, cor e `display: standalone`, com ícone simples). | No iPhone, o push só funciona com o app instalado na tela inicial, e a instalação depende do manifest. Sem ele, só dá para testar o push no Android e no computador. Ícones caprichados e o convite para instalar continuam na Fase 5. | Baixo: antecipa um pedaço da Fase 5. |
| D9 | O push vai **só** nos dois casos do documento: pedido de força (para os colegas) e resposta (para quem pediu). Inscrições que expiraram (erro 404 ou 410) são apagadas no envio. | É o que está no documento. Lembretes de treino estão fora da v1. | Nenhum. |
| D10 | Uso a `web-push`, como no guia oficial do Next.js, e confiro a versão 4 na implementação. As chaves VAPID eu gero direto no `.env.local`, sem mostrar no chat. Você copia de lá para a Vercel. | É gratuito e é o padrão. | Nenhum. |

## Bloco A — tarefas (testes antes do código)

1. **Banco: contestação e pausa.** Migration `20261205000200_contestacao_pausa.sql`:
   - **Contestação:** tabela `contestacoes` e coluna `checkins.base_contestacao`, preenchida pelo `fazer_checkin`; os check-ins antigos são calculados na migration. A RPC `contestar(checkin_id)` aceita dentro de 48h, de quem não é o autor, uma vez por pessoa e só de quem era do grupo no check-in (D2).
   - **Pausa:** tabela `pausas`, com as RPCs `pausar(semana)` e `cancelar_pausa(semana)`. Vale para a semana atual ou futuras, com no máximo 4 por ano pelo ano do domingo. Só cancela enquanto a semana não acabou.
   - **Leitura (RLS):** o grupo lê contestações e pausas. De ex-membros, só as pausas até a saída. A pessoa sempre lê as próprias linhas de `group_members`, de qualquer grupo (é o que o D1 precisa).
   - **Testes pgTAP:** `07_contestacao_pausa.test.sql`.
2. **Regras:**
   - `calcularOfensiva` passa a receber os períodos da pessoa em grupos (D1).
   - `regras-servidor.ts` liga as contestações (`checkinValido`) e as pausas reais.
   - `feed.ts` passa a dizer se cada check-in vale.
   - Testes Vitest das semanas sem grupo.
3. **Feed:**
   - botão "Contestar" com confirmação (D3) e a marca "Não vale";
   - um check-in anulado não libera outro no mesmo dia, como o banco já garante;
   - `aria-label` nos emojis de reação.
4. **Pausa no /perfil:** pausar a semana atual ou a próxima, ver as pausas do ano (x de 4) e cancelar.
5. **Ranking `/ranking`:** pontos do mês por pessoa e a semana atual à parte, como parcial. A guarda da rota vai no proxy (`ROTAS_COM_GUARDA`, com o teste de cobertura).
6. **Medalhas e recompensas:**
   - **Banco:** migration `20261205000300_medalhas_recompensas.sql`, com as tabelas `medalhas` e `recompensas`. Há RPCs para criar, apagar e marcar uma recompensa como cumprida. A pessoa só lê as próprias linhas, e só o servidor libera.
   - **Servidor:** um cliente admin (`src/lib/supabase/admin.ts`, só no servidor) grava medalhas e liberações quando o cálculo detecta, sem duplicar.
   - **Tela `/recompensas`:** medalhas, minhas recompensas (cadastrar, apagar e marcar como cumprida) e o aviso de recompensa liberada na tela inicial.
   - **Medalhas:** 1º check-in e ofensiva de 2, 4, 8, 12, 26 e 52 semanas, liberadas quando a semana termina, mesmo provisória, e nunca retiradas.

**Trava 2 do bloco A:** mostro o resumo e as mensagens de commit.

## Bloco B — tarefas

7. **Banco:** migration `20261205000400_forca_push.sql`.
   - `pedidos_forca`: 1 pedido ativo por pessoa, que expira em 24h.
   - `respostas_forca`: até 140 caracteres; quem pediu não responde ao próprio pedido; o pedido precisa estar ativo.
   - `push_inscricoes`: cada pessoa só lê e grava as próprias.
   - Testes pgTAP.
8. **"Tô desanimado":**
   - um botão na tela inicial;
   - os pedidos ativos dos colegas aparecem no topo, com as respostas e o campo para responder;
   - quem pediu recebe a sugestão do treino mínimo e o link `wa.me` com o texto pronto e o link do app.
9. **Push:**
   - `public/sw.js` (receber a notificação e abrir o app ao tocar nela);
   - o botão "Ativar notificações" no /perfil, com a explicação do iPhone (iOS 16.4+, app instalado);
   - o envio pelo servidor depois de pedir força e de responder (D9);
   - o `manifest` mínimo (D8);
   - os cabeçalhos de segurança do `sw.js`, como no guia do Next.js.

**Trava 2 do bloco B:** mostro o resumo e as mensagens de commit.

## O que você vai precisar fazer (passo a passo na hora)

- **Na Vercel:** cadastrar 4 variáveis.
  - `SUPABASE_SECRET_KEY`: a chave `sb_secret_…` do painel do Supabase.
  - `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` e `VAPID_SUBJECT`: copiadas do `.env.local`.
  - Eu não digito chaves em lugar nenhum por você.
- **No celular:** permitir as notificações. No iPhone, instale o app na tela inicial antes.

## Revisão e fechamento (em cada bloco)

- **Revisores:** `typescript-reviewer` (regras e telas) e `security-reviewer` (RLS, RPCs, chave secreta e push). Problemas CRITICAL e HIGH são corrigidos antes da trava 2.
- **Checagens:** lint, tipos, `npm test`, `npm run test:db`, build e teste no navegador com o Supabase local.
- O merge na `main`, as migrations na nuvem e o deploy ficam para depois, de novo com o seu OK.
