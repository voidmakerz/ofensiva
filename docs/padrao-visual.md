# Padrão visual do Ofensiva

O visual com o mascote Jab foi aprovado em dezembro de 2026. As telas que já existem não mudam.
Toda tela nova segue este guia. Se algo daqui não servir, pergunte antes de inventar um estilo novo.

## Cores (tokens do Tailwind em `src/app/globals.css`)

| Token | Uso |
|---|---|
| `fundo` #15110e | fundo da página |
| `superficie` / `superficie-2` | cartões / áreas dentro de cartões, painéis de confirmação |
| `borda` / `borda-controle` | bordas de cartão / bordas de controles (contraste 3:1) |
| `texto` / `apoio` | texto principal / texto de apoio, legendas |
| `brasa` (e `brasa-escura`) | ação principal, ofensiva, destaques |
| `tinta` | texto sobre `brasa` |
| `verde` | sucesso, ofensiva do grupo, "feito" |
| `azul` | escudos |
| `amarelo` | pontos, recompensas, treino mínimo |
| `perigo` | apagar, sair, contestar, erros |

Não use cores soltas fora desses tokens. A única exceção é o pódio do ranking.

## Tipografia

- Títulos: `font-titulo` (Baloo), `font-extrabold`.
- Texto: Nunito (padrão), quase sempre `font-semibold` ou `font-extrabold`.
- Título da página: utilitário `titulo-pagina`, via `<Cabecalho>`.

## Estrutura de uma tela

- Envolva a tela em `<Tela>`. Use `abas` só nas 5 telas da barra (Início, Feed, Ranking, Prêmios, Perfil).
- Telas internas usam `<Cabecalho titulo="..." voltar="/rota" />` e ficam sem barra de abas.
  Rotas com parâmetro (`[id]`) não podem ter a barra, porque ela lê a URL fora do Suspense.
- O conteúdo que lê dados fica dentro de `<Suspense fallback={<Carregando />}>`.
- Para estado vazio, use o Jab (`<Jab humor="preocupado" decorativo />`) com título, uma frase e um botão do que fazer.

## Componentes e utilitários

- Utilitários: `cartao`, `campo`, `rotulo`, `botao-principal`, `botao-secundario`, `botao-perigo`, `botao-texto`,
  `opcao` (com `aria-pressed`) e `mensagem-erro` (com `role="alert"`).
- Ícones: `<Icone nome="..." />`. São de traço, desenhados no próprio arquivo, sem biblioteca. Ícone novo vai em
  `src/components/Icone.tsx`, no mesmo estilo (24x24, traço).
- Confirmações: `<ConfirmarAcao>`, ou um painel na própria tela como "Contestar" e "Apagar". Nunca use `window.confirm`.
- Diálogos em tela cheia: `<dialog>` com `showModal()`, como a apresentação e a `FotoAmpliavel`.
- Mascote: `<FalaDoJab humor="...">` para orientar. Humores: feliz, guarda, comemorando, preocupado, escudo, triste,
  dormindo.

## Texto

- Português do Brasil, frases curtas, falando com "você".
- Diga o que fazer a seguir, sobretudo em erros. Exemplo: "A foto não subiu. Confira sua internet e toque em enviar de novo."

## Acessibilidade (obrigatório)

- Alvos de toque de pelo menos 44px nas ações principais.
- Todo controle tem rótulo visível ou `aria-label`.
- Ao abrir um painel ou diálogo, o foco vai para ele; ao fechar, volta para o botão de origem.
- Animações só com `motion-safe:` e sempre finitas.
