---
name: gamu-ui
description: Use ao criar ou mudar qualquer tela da GAMU Modas (vitrine Astro, painel /admin, componentes React, transições, gráficos, Storybook). Diz quais bibliotecas, tokens, receitas e regras de design o projeto usa e onde cada coisa mora.
---

# GAMU Modas — UI, bibliotecas e regras

Leia `PRODUCT.md` (verdade do produto) e `.impeccable/surfaces/src-pages-index-astro.md` (contrato de direção da vitrine) antes de mexer na vitrine.

## Stack de interface

| Camada | O quê | Onde |
| --- | --- | --- |
| Páginas | Astro 7 SSR + Tailwind v4 | `src/pages`, `src/components/*.astro`, `src/layouts` |
| Ilhas React | `@astrojs/react`, React 19 (`client:load`) | `src/components/admin/Painel.tsx` |
| shadcn/ui | preset radix-nova, `components.json`, alias `@/` | `src/components/ui/*`, `src/lib/utils.ts` (`cn`) |
| Tremor Raw | Card, Badge, ProgressBar, BarList (Apache-2.0, cópia sem mudança de estilo) | `src/components/tremor/*` + `LICENSE` |
| Gráficos | Recharts 3 | `Painel.tsx` |
| Transições | transitions.dev (receitas grátis) | receitas em `src/transitions/*.md`, CSS em `src/styles/transitions.css` |
| Scroll | GSAP 3 + ScrollTrigger (`gsap.matchMedia`) | script de `src/pages/index.astro` (seção "Como comprar") |
| Catálogo | Storybook 11 (react-vite + Tailwind) | `.storybook/`, `src/stories/*.stories.tsx` |
| Anti-slop | Impeccable (skill + hooks + `impeccable detect`) | `.claude/skills/impeccable`, `.impeccable/` |

Comandos: `npm run dev`, `npm run storybook` (porta 6006), `npm run build-storybook`, `npx astro check`,
`.claude/skills/impeccable/scripts/impeccable detect --json <arquivos>`.

## Tokens e estilos

- Cores da marca (fixas, não mudar): `src/styles/global.css` → `linho, areia, creme, rose-po, rose, linha, ouro, ouro-claro, ouro-texto, tinta, cacau`.
- Tokens do shadcn (`--primary`, `--border`…) apontam para a marca em `src/styles/ui-tokens.css`. Não aplicar as regras de base do shadcn (`body`, `*`) — mantêm a biblioteca isolada.
- `dark:` só com a classe `.dark` (`@custom-variant` em `global.css`); o site é claro.
- Fontes: Geist (interface), Bodoni Moda itálico só no slogan/palavra de ênfase (`<em>` em `.titulo-secao`), Jost light só no wordmark.
- Botões da vitrine: `.botao` + `.botao-escuro` (ação principal) / `.botao-claro` (secundária) / `.botao-sm`. Sem círculo de seta, sem vidro.
- Preços com `tabular-nums`; promoção em `#9c1426`.

## Receitas do transitions.dev em uso

Instalar: `npx transitions-dev add <slug> --dir src/transitions` e copiar o bloco CSS para `src/styles/transitions.css` (sem mudar comportamento; só cores via variáveis no fim do arquivo). Sempre manter o bloco `prefers-reduced-motion`.

- `tabs-sliding` → abas "Em alta agora" (home).
- `notification-badge` → contador da sacola (Header).
- `panel-reveal` → conteúdo do menu do celular.
- `error-state-shake` → tamanho não escolhido (Provador).
- `success-check` → "Na sacola" (Provador).
- Também instaladas para uso futuro: `toast`, `texts-reveal`, `skeleton-reveal`, `number-pop-in`, `menu-dropdown`, `accordion`.

Atenção: o CSS das receitas não fica em camada, então vence utilitários do Tailwind (`hidden`, `flex`). Envolva o elemento da receita em outro elemento quando precisar trocar `display`.

## Vitrine (Persuade) — regras

1. Uma peça de cada vez: hero com uma peça e compra direta (`Provador.astro`), abas com no máximo 4 peças, uma peça em evidência no campo escuro.
2. Toda tela leva à próxima ação: tamanho → sacola → WhatsApp.
3. Verdade: estoque real (tamanho esgotado riscado), sem urgência falsa, sem depoimentos/números inventados. Exemplo de mensagem usa `montarMensagem` do servidor.
4. Proibido (Impeccable craft floor): eyebrow/kicker acima de título, texto em degradê, vidro decorativo, cards iguais de ícone+título como estrutura, barra lateral colorida em caixa, sombra dura deslocada, emoji como ícone.
5. Movimento: um momento autoral (história GSAP) + entradas curtas; ease `cubic-bezier(0.22,1,0.36,1)`; sempre respeitar `prefers-reduced-motion`.
6. Celular primeiro: alvos ≥ 44px, testar em 390px e 1440px.

## Admin (Operate)

O painel é ferramenta: `Painel.tsx` recebe dados já calculados no servidor (`src/pages/admin/index.astro`): KPIs (Tremor Card + Badge), vendas confirmadas por dia (Recharts AreaChart), pedidos confirmados (Tremor ProgressBar), peças mais pedidas (Tremor BarList), estoque por peça (Recharts BarChart). Estados vazios escritos em texto.

## Bibliotecas (regras do Dev Design Library)

- MCP `devlibs` configurado em `.mcp.json` (exige login na conta Dev Libraries na primeira vez). Use `search_components` → `get_install_plan` → `get_library_setup`.
- Não reestilizar componentes de biblioteca; manter a licença junto do código; não mudar componentes existentes ao instalar; uma versão só de cada dependência compartilhada (React, Vite, Tailwind); se duas bibliotecas conflitarem, parar e perguntar.
- Depois de instalar, mostrar o componente numa story do Storybook (`src/stories`).
- Componentes `.astro` não rodam no Storybook: espelhe a marcação/classes em `src/stories/Vitrine.stories.tsx`.
