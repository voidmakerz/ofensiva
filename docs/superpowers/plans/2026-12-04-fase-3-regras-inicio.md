# Fase 3 — módulo de regras, tela inicial e recomendações

Fluxo: ECC `orch-add-feature` (tamanho **grande**: segue um documento de design, cria um módulo novo e muda uma política do banco).
Fases do fluxo: pesquisa → plano (**trava 1**) → testes primeiro → revisão → commits (**trava 2**).
Branch: `fase-3`. Nada vai para a nuvem nem para a `main` sem o OK do Lucas.

Spec: `docs/superpowers/specs/2026-12-03-ofensiva-design.md`, seções 4.1 a 4.7, 4.10, 5.1, 8 e 9.

## O que a Fase 3 entrega

1. **Módulo de regras** em `src/lib/regras/`. São funções puras, sem banco e sem relógio: o "hoje" chega como parâmetro. Os testes vêm primeiro (Vitest). O módulo calcula:
   - meta da semana;
   - ofensiva individual, com escudos e retorno;
   - pausa e contestação, aplicadas sobre o histórico;
   - ofensiva do grupo;
   - pontos e ranking.
2. **Tela inicial nova** (seção 5.1):
   - a minha semana ("2 de 3", com os dias da rotina marcados);
   - a minha ofensiva e os escudos;
   - a ofensiva do grupo;
   - o botão grande de check-in;
   - a recomendação do dia;
   - uma comemoração quando a meta da semana é cumprida.
3. **Recomendações** (seção 4.10): textos fixos, sem IA, que mudam conforme o dia.

Ficam para a Fase 4, como no documento: telas de ranking e recompensas, medalhas, contestação, pausa, "Tô desanimado" e push.

## Decisões que preciso que você aprove

| # | Decisão | Por quê | Custo se estiver errada |
|---|---|---|---|
| D1 | O módulo já calcula pausa, contestação, pontos e ranking. Até a Fase 4, os dados de pausa e contestação chegam vazios. | A seção 8 do documento pede esses testes no módulo de regras. Assim a Fase 4 só cria as tabelas e as telas. | Baixo: código que só será usado na Fase 4. |
| D2 | O código do convite e a lista de membros saem da tela inicial. Os links para Feed, Rotina e Perfil continuam. | A seção 5.1 não inclui esses itens, e o /perfil já mostra os dois. | Nenhum: é só mudar o lugar de volta. |
| D3 | A recomendação segue esta ordem: (1) meta da semana cumprida → comemoração; (2) dia de rotina sem check-in → "hoje é dia de treino" + treino mínimo da modalidade; (3) nos outros casos (fora da rotina ou já treinou hoje) → dica de descanso ativo. As dicas giram pela data. | O documento lista os 3 casos, mas não diz o que vem primeiro. | Baixo: é só trocar a ordem. |
| D4 | Uma migration nova permite ao grupo ler a rotina de quem **já saiu** do grupo. | A ofensiva do grupo é recalculada desde o início e precisa da meta de ex-membros nas semanas em que eles participaram. A política atual esconde essas rotinas. | Quem saiu continua com os dias da rotina visíveis para o grupo antigo. |
| D5 | Ex-membro participa da ofensiva do grupo nas semanas em que esteve no grupo, incluindo a semana em que saiu (seção 11). Só contam os check-ins feitos neste grupo. | É a regra do documento. Check-ins feitos em outro grupo não são visíveis. | Caso raro: alguém que saiu de outro grupo no meio de uma semana. |
| D6 | Nenhuma biblioteca de datas nova. As datas ficam no formato `YYYY-MM-DD`, com contas em UTC, como em `src/lib/datas.ts`. | O fuso é único e a semana é fixa (seg–dom), então dá para fazer sem biblioteca. Uma biblioteca seria uma dependência a mais. | Baixo. |
| D7 | A última semana fechada aparece como **provisória** até a terça seguinte, inclusive (seção 4.3). A ofensiva já conta essa semana, com a marca "provisório". | É a regra do documento. Sem contestação (Fase 4), o resultado não muda. | Nenhum. |
| D8 | Corrijo junto o "Meta semanal: 1 dias" da tela de rotina. Esse item estava nas pendências. | A tela inicial vai mostrar números de dias parecidos, então o mesmo erro de plural apareceria lá. | Nenhum. |

Pendência que **não** entra: a RPC `estado_acesso` (juntar as 3 consultas do proxy em 1). A Fase 3 não cria rotas novas, então ela pode esperar. Só entra se você pedir.

## Interfaces do módulo (`src/lib/regras/`)

- `semana.ts`: `type DataISO = string` (`YYYY-MM-DD`), `somarDias`, `diaDaSemana` (1=seg … 7=dom), `segundaDa`, `domingoDa`, `semanasEntre(segA, segB)`, `semanaProvisoria(segunda, hoje)` (verdadeiro até a terça seguinte, inclusive).
- `meta.ts`: `type RotinaHist = { dias: number[]; valeAPartirDe: DataISO }`.
  - `metaDaSemana(rotinas, segunda)` devolve `{ meta, inicio } | null`.
  - A primeira semana é parcial: conta os dias da rotina entre o início e domingo. Se der 0, a semana é ignorada. Se der 1, a meta é 1.
  - A rotina que vale numa semana é a mais recente com `valeAPartirDe ≤ domingo`.
- `contestacao.ts`: `checkinValido(contestacoes, base)` é falso quando as contestações passam da metade da base. Com base 0, o check-in sempre vale.
- `ofensiva.ts`: `calcularOfensiva({ rotinas, checkinsValidos: DataISO[], pausas: DataISO[] /* segundas */, hoje })` devolve:
  - `{ ofensiva, escudos, contadorEscudo, semanas: ResultadoSemana[], atual, ultimaFechada }`;
  - `atual` traz `{ segunda, meta, feitos, cumprida, pausada }`;
  - `ultimaFechada` traz também `provisoria`.
  - Mais `podePausar(pausas, segunda)`, que conta no máximo 4 pausas por ano, pelo ano do domingo.
- `grupo.ts`: `calcularOfensivaGrupo({ membros: { entrouEm, saiuEm, rotinas, checkinsValidos, pausas }[], hoje })` devolve `{ ofensiva, atual: { participantes, cumpriram, necessarios } }`.
  - O mínimo para a semana contar é `max(1, floor(0,8 × participantes))`, calculado com inteiros.
- `pontos.ts`: `pontosDaSemana(feitos, meta, pausada)` e `pontosDoMes(semanas, 'YYYY-MM')`, que soma as semanas cujo domingo cai no mês.
- `recomendacoes.ts`: `recomendacaoDoDia({ hoje, diaDeRotina, treinouHoje, metaCumprida, modalidade })` devolve `{ tipo, titulo, texto }`.

No servidor fica `src/lib/regras-servidor.ts`, com `carregarPainel()` (usa `React.cache`). Ele busca:
- as minhas rotinas e os meus check-ins;
- os membros do grupo, inclusive os que saíram;
- as rotinas e os check-ins do grupo (`user_id`, `data_local`).

Depois chama o módulo. A data de hoje vem de `dataLocalSP(new Date())`.

## Tarefas (cada uma com os testes antes do código)

1. **Semana e meta.** Arquivos `semana.ts` e `meta.ts`, com testes de:
   - virada de semana, de mês e de ano;
   - 23:59 × 00:00 em São Paulo, via `dataLocalSP`;
   - primeira semana parcial com meta 0, 1 e normal;
   - troca de rotina valendo na segunda seguinte;
   - fim de semana na rotina.
2. **Ofensiva individual.** Arquivos `ofensiva.ts` e `contestacao.ts`, com testes de:
   - reposição fora da rotina e no fim de semana;
   - escudo: ganho no 4º, máximo de 2, contador zerando mesmo no máximo, uso, e a perda que zera o contador mas mantém os escudos;
   - pausa: na semana atual, futura e o limite anual;
   - retorno: N ≥ 2, N = 1 sem retorno, janela de 12 semanas e semanas pausadas no meio;
   - contestação que anula um check-in antigo e muda o resultado;
   - semana atual parcial e semana provisória.
3. **Ofensiva do grupo, pontos e ranking.** Arquivos `grupo.ts` e `pontos.ts`, com testes de:
   - grupos com 1, 2 e 5 participantes;
   - semana sem participantes;
   - ex-membro e membro na primeira semana parcial;
   - pontos com teto na meta;
   - semana pausada valendo 0;
   - mês contado pelo domingo, com uma semana que atravessa a virada do mês.
4. **Recomendações.** Arquivo `recomendacoes.ts`, com os textos de treino mínimo por modalidade, as dicas de descanso ativo e as comemorações. Testes da ordem do D3 e da rotação por data. Os textos são gerais, sem prescrição médica.
5. **Dados.**
   - Migration `supabase/migrations/20261205000100_rotinas_ex_membros.sql` (D4).
   - Teste pgTAP `06_regras_dados.test.sql`: o grupo lê a rotina do ex-membro, e quem é de fora continua sem ler.
   - `regras-servidor.ts`.
6. **Tela inicial.**
   - `src/app/page.tsx`, dividido em componentes pequenos: semana, ofensiva, grupo e recomendação.
   - A comemoração usa animação em CSS e respeita `prefers-reduced-motion`.
   - Correção do plural (D8).
   - Teste no navegador com o Supabase local: usuário novo, primeira semana, meta cumprida e grupo com 2 pessoas.

## Revisão e fechamento

- Revisores: `code-reviewer`, `typescript-reviewer` e `react-reviewer` no código; `database-reviewer` e `security-reviewer` na migration, porque ela muda uma política de RLS.
- Problemas CRITICAL e HIGH são corrigidos antes da trava 2.
- No fim: lint, tipos, `npm test`, `npm run test:db`, build e o roteiro de teste na mão.
- **Trava 2:** mostro o resumo das mudanças e as mensagens de commit (`feat:` / `test:` / `fix:`) e só faço o commit com o seu OK.
- O merge na `main`, a migration na nuvem e o deploy ficam para depois, de novo com o seu OK.
