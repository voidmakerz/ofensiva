# Fase 5: uso diário

**Objetivo:** corrigir a foto que falhava no Android e incluir o que faltava no dia a dia: editar e apagar
check-in, renomear o grupo, foto em tela cheia, perfil de membro, aviso de instalar e excluir a conta.

**Spec:** `docs/superpowers/specs/2026-12-03-ofensiva-design.md` (seções 5 e 11) e `docs/padrao-visual.md`.

## Decisões

- **Foto:** a compressão é própria, sem `browser-image-compression`. O tipo vem dos primeiros bytes do
  arquivo, porque alguns Androids mandam `file.type` vazio. A foto é aberta com `createImageBitmap`
  (orientação do EXIF) e, se isso falhar, com `<img>`. HEIC é convertido com `heic-to/csp`, carregado só
  quando precisa. O resultado é sempre JPEG dentro do limite do bucket. O formulário tem os botões
  "Tirar foto" (`capture`) e "Galeria", mostra o erro de cada etapa e não perde a foto se o envio falhar.
- **Apagar check-in:** apaga a linha de verdade, e reações e contestações saem em cascata. Assim feed,
  regras, ranking e medalhas não precisam de filtro. Para manter a regra da contestação (seção 4.2), um
  check-in contestado que é apagado bloqueia o dia em `dias_sem_novo_checkin`.
- **Editar:** só modalidade, comentário e treino mínimo, que não mudam a contagem.
- **Renomear grupo:** `renomear_grupo`, só para o admin, com as mesmas regras de nome de `criar_grupo`.
- **Excluir conta:** `preparar_exclusao_conta` confere a regra do admin e lista as fotos. O app apaga as
  fotos e chama `auth.admin.deleteUser`, e os dados saem em cascata (as FKs passaram a ter
  `on delete cascade`; `groups.criado_por` vira `set null`).
- **Perfil de membro:** `/membro/[id]`, só para quem está no meu grupo agora. É uma tela interna, sem a
  barra de abas.
- **Aviso de instalar:** usa o botão do navegador quando existe; no iPhone, mostra o passo a passo do
  Safari; no Android sem o botão, explica pelo menu do navegador.
- **Adiado:** lembrete diário por push (precisa de cron; conferir o limite do plano grátis da Vercel).

## Migrações

- `20261211000100_apagar_editar_checkin.sql`
- `20261211000200_renomear_grupo.sql`
- `20261211000300_excluir_conta.sql`

## Testes

- Banco: `10_apagar_editar_checkin`, `11_renomear_grupo` e `12_excluir_conta` (pgTAP).
- Unitários: `src/lib/imagem/formato.test.ts` e `src/lib/instalar.test.ts`.
- Navegador, no tamanho de celular: JPEG grande, PNG, WebP, arquivo sem tipo e um PDF recusado; editar e
  apagar (a foto sai do Storage); renomear; tela cheia com Esc e foco; perfil de membro; aviso de
  instalar; excluir uma conta descartável.
- Falta testar em aparelho real: HEIC no iPhone e foto da nuvem no Android.
