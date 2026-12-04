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

## Mundo da vitrine: "catálogo marcado"

A vitrine é um catálogo impresso. Detalhes completos em `DESIGN.md`; o resumo:

- Cada peça é um **selo** (`Selo.astro`) com código de catálogo `J-01` (letra da seção + número por ordem de cadastro, `src/lib/codigos.ts`; o servidor entrega via `catalogoPublico()` e `/api/catalogo`).
- **Círculo de caneta = está na sacola** (`Caneta.astro tipo="circulo"`; o Header marca `data-marcada` em todo `[data-selo]`). **Risco à mão = esgotado** (`tipo="risco"`, código/nome riscados também).
- Seções com letra em bloco rosé (`.chave`), faixas rosé, traço tinta 1,5px (`.quadro`), papel areia com fibra (no `body`).
- Tipos: League Gothic caixa alta (`.gotico`, `.titulo-secao`, `.rotulo`), Geist Mono para códigos e preços (`.codigo`), Geist no texto, Bodoni Moda só no wordmark.
- Botões retangulares: `.botao` (contorno), `.botao-escuro` (ação principal), `.botao-sm`; hover/pressionado = anel duplo.
- Sacola = **folha de pedido** (`Sacola.astro`), envio pelo WhatsApp (o servidor recalcula preço/estoque).
- Loja física = `Mapa.astro`: endereço/horário do painel `/admin/config`; o mapa do Google Maps (embed sem chave) e "Como chegar" só aparecem quando o endereço deixa de ser o de exemplo (`loja.enderecoDefinido`). CSP libera `frame-src` google.
- Cores da marca (fixas): `linho, areia, creme, rose-po, rose, linha, ouro, ouro-claro, ouro-texto, tinta, cacau` em `src/styles/global.css`. Promoção em `#9c1426`.
- Tokens do shadcn apontam para a marca em `src/styles/ui-tokens.css` (não aplicar as regras de base do shadcn).

## Receitas do transitions.dev em uso

Instalar: `npx transitions-dev add <slug> --dir src/transitions` e copiar o CSS para `src/styles/transitions.css` (sem mudar comportamento). Sempre manter o bloco `prefers-reduced-motion`.

- `notification-badge` → contador da sacola (Header). `panel-reveal` → menu do celular.
- `error-state-shake` → tamanho não escolhido. `success-check` → "Na sacola" (Provador).
- Instaladas e ainda sem uso: `tabs-sliding`, `toast`, `texts-reveal`, `skeleton-reveal`, `number-pop-in`, `menu-dropdown`, `accordion`.

Atenção: o CSS das receitas não fica em camada e vence utilitários do Tailwind (`hidden`, `flex`): envolva o elemento quando precisar trocar `display`. Classes próprias em `@layer components` não aceitam variantes (`lg:botao` não funciona).

## Vitrine (Persuade) — regras

1. Tudo leva à próxima ação: tamanho → sacola (folha) → WhatsApp.
2. Verdade: estoque real (tamanho esgotado riscado), sem urgência falsa, sem depoimentos/números inventados, sem endereço de exemplo publicado.
3. Proibido (Impeccable craft floor): eyebrow/kicker acima de título, texto em degradê, vidro decorativo, cards iguais de ícone+título, barra lateral colorida em caixa, sombra dura deslocada, emoji como ícone, cantos arredondados grandes/pílulas.
4. Movimento: GSAP só em "Como comprar" (traço da rota) e na entrada dos selos; ease `cubic-bezier(0.22,1,0.36,1)`; respeitar `prefers-reduced-motion`.
5. Celular primeiro: barra inferior fixa (Catálogo, Loja física, Sacola, WhatsApp), alvos ≥ 44px, testar em 390px e 1440px.

## Admin (Operate)

O painel é ferramenta: `Painel.tsx` recebe dados já calculados no servidor (`src/pages/admin/index.astro`): KPIs (Tremor Card + Badge), vendas confirmadas por dia (Recharts AreaChart), pedidos confirmados (Tremor ProgressBar), peças mais pedidas (Tremor BarList), estoque por peça (Recharts BarChart). Estados vazios escritos em texto.

## Bibliotecas (regras do Dev Design Library)

- MCP `devlibs` configurado em `.mcp.json` (exige login na conta Dev Libraries na primeira vez). Use `search_components` → `get_install_plan` → `get_library_setup`.
- Não reestilizar componentes de biblioteca; manter a licença junto do código; não mudar componentes existentes ao instalar; uma versão só de cada dependência compartilhada (React, Vite, Tailwind); se duas bibliotecas conflitarem, parar e perguntar.
- Depois de instalar, mostrar o componente numa story do Storybook (`src/stories`).
- Componentes `.astro` não rodam no Storybook: espelhe a marcação/classes em `src/stories/Vitrine.stories.tsx`.
