---
name: GAMU Modas
description: Catálogo marcado de jeans e moda feminina; a cliente circula as peças e fecha a folha de pedido no WhatsApp.
colors:
  tinta: "#221a18"
  rose: "#d9ae9f"
  rose-po: "#efd9d1"
  ouro-texto: "#8a6a34"
  ouro: "#b08a4e"
  ouro-claro: "#e6c98a"
  areia: "#f1e8e3"
  linho: "#fbf6f2"
  cacau: "#6e5a55"
  vermelho-recado: "#9c1426"
typography:
  display:
    fontFamily: "League Gothic, Arial Narrow, Helvetica Neue Condensed, sans-serif"
    fontSize: "clamp(4.2rem, 20vw, 8.6rem)"
    fontWeight: 400
    lineHeight: 0.84
    letterSpacing: "0.01em"
  headline:
    fontFamily: "League Gothic, Arial Narrow, Helvetica Neue Condensed, sans-serif"
    fontSize: "clamp(2.6rem, 1.8rem + 3.4vw, 4.4rem)"
    fontWeight: 400
    lineHeight: 0.9
    letterSpacing: "0.01em"
  title:
    fontFamily: "League Gothic, Arial Narrow, Helvetica Neue Condensed, sans-serif"
    fontSize: "2.4rem"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.01em"
  label:
    fontFamily: "League Gothic, Arial Narrow, Helvetica Neue Condensed, sans-serif"
    fontSize: "1.35rem"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.03em"
  codigo:
    fontFamily: "Geist Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.95rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "0.02em"
    fontFeature: "tnum"
  body:
    fontFamily: "Geist, Helvetica Neue, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.625
  wordmark:
    fontFamily: "Bodoni Moda, Didot, Times New Roman, serif"
    fontWeight: 700
    letterSpacing: "0.02em"
rounded:
  foto: "1px"
  botao: "3px"
  quadro: "4px"
  redondo: "9999px"
spacing:
  passe-partout: "4px"
  quadro: "16px"
  quadro-lg: "20px"
  margem-sm: "16px"
  margem-md: "24px"
  margem-lg: "40px"
  pagina: "1400px"
components:
  button-primary:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.linho}"
    typography: "{typography.label}"
    rounded: "{rounded.botao}"
    padding: "0.2rem 1.6rem 0"
    height: "3.25rem"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.tinta}"
    typography: "{typography.label}"
    rounded: "{rounded.botao}"
    padding: "0.2rem 1.6rem 0"
    height: "3.25rem"
  button-sm:
    rounded: "{rounded.botao}"
    padding: "0.15rem 1rem 0"
    height: "2.75rem"
  campo:
    backgroundColor: "{colors.linho}"
    textColor: "{colors.tinta}"
    typography: "{typography.body}"
    rounded: "{rounded.botao}"
    padding: "0 1rem"
    height: "3rem"
  chave:
    backgroundColor: "{colors.rose}"
    textColor: "{colors.tinta}"
    height: "2.25rem"
    width: "2.25rem"
  selo-foto:
    backgroundColor: "{colors.linho}"
    rounded: "{rounded.botao}"
    padding: "{spacing.passe-partout}"
  quadro:
    backgroundColor: "{colors.linho}"
    rounded: "{rounded.quadro}"
    padding: "{spacing.quadro}"
  etiqueta-codigo:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.linho}"
    typography: "{typography.codigo}"
    padding: "0.125rem 0.375rem"
  tamanho:
    backgroundColor: "{colors.linho}"
    textColor: "{colors.tinta}"
    typography: "{typography.codigo}"
    rounded: "{rounded.botao}"
    height: "3rem"
  tamanho-escolhido:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.linho}"
  contador-sacola:
    backgroundColor: "{colors.ouro-claro}"
    textColor: "{colors.tinta}"
    typography: "{typography.codigo}"
    rounded: "{rounded.redondo}"
    height: "20px"
---

# Design System: GAMU Modas

## Overview

**Creative North Star: "O Catálogo Marcado"**

A vitrine da GAMU é um catálogo impresso de loja de bairro que a cliente marca à caneta. Cada peça é um selo pequeno emoldurado com código de seção (J-01, V-02), as seções são letras em tinta sobre blocos rosé, e marcar uma peça é literalmente circulá-la: o círculo de caneta dourada aparece quando a peça está na sacola. A sacola não é carrinho, é a folha de pedido do catálogo, enviada pelo WhatsApp. A loja física entra como a página de mapa do catálogo, com as mesmas letras de seção como legenda das araras.

O material é papel areia com fibra, tinta quase preta em traço de 1,5px e tipografia de impresso: gótico condensado em caixa alta para tudo que é título e rótulo, mono para tudo que é código ou preço, sans neutra para texto corrido. A densidade é de catálogo: muitas peças pequenas em grade, cada uma com presença dada pela moldura e pelo código, não pelo tamanho da foto. Prova visual é feita com marcas de mão, nunca com selos de marketing: esgotado é riscado à mão, promoção é preço riscado.

Este sistema vale para a vitrine (home, loja, peça, sacola, mapa, 404). O painel `/admin` é ferramenta de operação, construído com Tremor, Recharts e shadcn sobre os tokens de `ui-tokens.css`, e não segue este mundo.

**Key Characteristics:**
- Papel areia com ruído de fibra fixo, sem degradê.
- Traço de tinta de 1,5px em molduras, réguas, campos e botões.
- Letras de seção em blocos rosé (a "chave" do catálogo) e códigos em mono em cada peça.
- Marcas de caneta desenhadas à mão: círculo dourado = na sacola, risco em tinta = esgotado.
- League Gothic em caixa alta para display e rótulos; Geist Mono para códigos e preços; Geist para texto; Bodoni Moda só no wordmark.
- Botões retangulares de quina viva; o estado ativo é um contorno duplo.

## Colors

Paleta de impresso em duas cores mais papel: tinta quase preta, rosé de chave de seção e um dourado de caneta, sobre areia.

### Primary
- **Tinta de Catálogo** (tinta): texto, todos os traços (molduras, réguas, bordas de campo), fundo do botão de ação, etiquetas de código sobre foto, o risco de esgotado. É a cor que mais aparece depois do papel.

### Secondary
- **Rosé de Chave** (rose): os blocos de letra de seção, a régua de 3px sob o cabeçalho, sob o título da folha de pedido e no topo do rodapé, a faixa da seção em destaque na home, a seleção de texto. Sempre com texto em tinta por cima.
- **Rosé Pó** (rose-po): fundo do espaço de foto ainda vazia ("Foto em breve") e do painel de imagem do guia de jeans.

### Tertiary
- **Ouro de Caneta** (ouro-texto): a tinta da caneta que circula as peças e traça a rota do "Como comprar"; também o anel da cor escolhida e o cursor de texto. É o dourado legível sobre areia.
- **Ouro** (ouro): dourado da marca, cor de anel de foco das bibliotecas (`--ring`); na vitrine aparece pouco.
- **Ouro Claro** (ouro-claro): o contador da sacola (bolinha com número) e textos de destaque sobre fundo escuro.

### Neutral
- **Papel Areia** (areia): fundo da página, com a textura de fibra; também fundo da sacola e do menu.
- **Linho** (linho): superfície mais clara dentro do papel: interior dos selos (passe-partout), quadros de destaque, campos, barra inferior do celular, rodapé, texto sobre tinta.
- **Cacau** (cacau): texto secundário, legendas, rótulos de campo, preço riscado, contagens.

### Semantic
- **Vermelho de Recado** (vermelho-recado): preço promocional, mensagem de erro, aviso de estoque e fundo da etiqueta de desconto na página da peça. Uso pontual, sempre como recado, nunca como decoração.

Os tokens `creme` e `linha` existem em `global.css` mas a vitrine não os usa; servem ao painel.

### Named Rules
**A Regra da Duas Cores e Papel.** Toda superfície da vitrine se resolve com tinta e rosé sobre areia/linho; o dourado só aparece como marca de caneta ou contador, e o vermelho só como recado (promoção, erro). Se um elemento novo precisar de outra cor para se destacar, ele precisa de traço, não de cor.

**A Regra da Chave Rosé.** Rosé cheio é reservado a letras de seção e réguas. Não vira fundo de botão, de card ou de seção inteira (a única faixa rosé larga é o cabeçalho da seção em destaque, que é ela mesma uma chave ampliada).

## Typography

**Display Font:** League Gothic (com Arial Narrow, Helvetica Neue Condensed)
**Body Font:** Geist (com Helvetica Neue, Arial)
**Label/Mono Font:** Geist Mono (com ui-monospace, Menlo)
**Wordmark:** Bodoni Moda 700 + Jost 300, só no logotipo

**Character:** O gótico condensado em caixa alta dá a voz de catálogo impresso e preenche a largura; o mono dá a sensação de numeração e tabela de preço; o Geist fica quieto no texto corrido. O Bodoni do wordmark é a marca, não uma família do sistema.

### Hierarchy
- **Display** (League Gothic 400, clamp(4.2rem, 20vw, 8.6rem) no celular e clamp(5rem, 7.2vw, 8.4rem) no desktop, entrelinha 0.84, `text-wrap: balance`): só o slogan da capa.
- **Headline** (League Gothic 400, clamp(2.6rem, 1.8rem + 3.4vw, 4.4rem), entrelinha 0.9): títulos de seção da página ("Como comprar", "Loja física", nome da seção em destaque).
- **Title** (League Gothic 400, 1.6rem a 2.6rem, entrelinha 0.95 a 1): título de quadro e de estado ("Folha de pedido", "Pedido anotado"), nome da peça na ficha, nomes de seção no menu.
- **Label** (League Gothic 400, 1.35rem, entrelinha 1, tracking 0.03em, caixa alta): o título do próprio quadro ou campo ("Tamanho", "Total", "Seções"). O rótulo de botão usa a mesma família em 1.45rem (1.2rem no pequeno), tracking 0.04em.
- **Código** (Geist Mono 600, 0.7rem a 1.9rem, tracking 0.02em, números tabulares): códigos de peça, preços, tamanhos, contagens, faixa de aviso do topo, total da folha.
- **Body** (Geist 400, 1rem a 1.05rem, entrelinha relaxed ~1.625, até ~30rem de largura): texto de apoio, sempre em cacau quando secundário.
- **Nome da peça no selo** (Geist, 0.7rem a 0.8rem, caixa alta, tracking 0.04em a 0.05em): a legenda pequena sob o código.

### Named Rules
**A Regra do Rótulo É o Título.** O rótulo gótico é o título do bloco em que está, nunca uma linha pequena acima de outro título. Um quadro tem um rótulo com régua de 1,5px embaixo e o código ou contagem alinhado à direita, e só.

**A Regra do Número em Mono.** Todo código, preço, tamanho e quantidade é Geist Mono com números tabulares. Preço em sans ou em gótico quebra o catálogo.

**A Regra do Bodoni Único.** Bodoni Moda aparece só no wordmark GAMU. Não é fonte de título.

## Layout

Página centrada com largura máxima de 1400px e margens de 16px, 24px (≥640px) e 40px (≥1024px). As seções se separam por réguas de tinta (1,5px) em vez de grandes vazios ou fundos alternados.

A capa no desktop é um impresso de três colunas (0.95fr / 1.45fr / 0.95fr) divididas por fios verticais de 1,5px: slogan e índice de seções à esquerda, grade de selos no centro, ficha da peça da semana e folha de pedido à direita. No celular a ordem é título, ficha com compra direta, grade de selos em 3 colunas.

Grades de selos: 3 colunas no celular e 4 a partir de 640px na capa; 2/3/5 colunas na seção em destaque e na loja. Espaço horizontal de 16 a 20px, vertical de 24 a 36px. Quadros usam 16px de respiro (20px a partir de 640px; 32px nos quadros grandes de mapa e guia).

No celular há uma barra inferior fixa de quatro ações (Catálogo, Loja física, Sacola, WhatsApp) sobre linho com fio de tinta no topo; o item atual fica em tinta cheia. O cabeçalho é fixo, some ao rolar para baixo e volta ao subir.

Alvos de toque têm no mínimo 44px (h-11), botões 52px e tamanhos 48px.

## Elevation & Depth

Sistema plano de impresso. Não há sombras de profundidade: hierarquia vem do traço de tinta, do contraste linho sobre areia e das réguas rosé. A única "sombra" do sistema é o contorno duplo: um anel de 2,5px na cor do papel seguido de um anel de 1,5px de tinta, usado como estado (hover e pressionado de botão, foco de campo, miniatura de foto ativa). A variante dourada (2px de papel + 1,5px de ouro de caneta) marca a cor escolhida. Diálogos (sacola, menu) escurecem o fundo com tinta a 50%.

### Shadow Vocabulary
- **Contorno duplo** (`box-shadow: 0 0 0 2.5px var(--color-areia), 0 0 0 4px var(--color-tinta)`): estado ativo, hover de botão, foco de campo.
- **Contorno duplo dourado** (`box-shadow: 0 0 0 2px var(--color-areia), 0 0 0 3.5px var(--color-ouro-texto)`): amostra de cor escolhida.

### Named Rules
**A Regra do Papel Plano.** Nada flutua. Uma superfície se destaca por moldura de tinta ou por ser linho sobre areia, nunca por sombra projetada. (O cabeçalho fixo usa areia a 95% com desfoque de 2px só para continuar legível sobre o conteúdo que passa por baixo.)

## Shapes

Quinas vivas com o mínimo de arredondamento de impressão: 3px em botões, campos, tamanhos e moldura do selo, 4px no quadro, 1px na foto dentro do passe-partout. Bordas são sempre 1,5px de tinta (fios tracejados de 1px em tinta a 30–40% separam linhas dentro de listas e da folha de pedido). Réguas rosé de 3px marcam o início de um bloco importante (cabeçalho, sacola, rodapé, mapa).

O círculo é reservado: amostras de cor, o contador da sacola, o logo no rodapé, e os traços de caneta à mão. As letras de seção ficam em blocos retangulares sem raio.

As marcas de caneta são SVG de traço único com ponta arredondada e espessura fixa (`vector-effect: non-scaling-stroke`, 2,2 a 2,6px): o círculo aberto que não fecha perfeitamente, o X irregular do esgotado, a linha ondulada da rota.

## Components

### Buttons
Retângulos de impressão, sólidos e diretos.
- **Shape:** quina viva (3px), traço de tinta de 1,5px, altura mínima de 52px, rótulo em gótico 1.45rem caixa alta com 0.2rem de compensação no topo para centrar a caixa alta.
- **Primary (cheio):** tinta com texto linho. A ação de compra: "Pôr na sacola", "Enviar pelo WhatsApp", "Ver o catálogo".
- **Secondary (contorno):** transparente com texto tinta. Ação secundária: "Como chegar", "Voltar ao início".
- **Hover / Pressionado:** contorno duplo (anel de papel + anel de tinta); `aria-pressed="true"` usa o mesmo contorno. Ao clicar desce 1px. Transições de 150ms.
- **Pequeno:** 44px de altura, 1.2rem, padding lateral de 1rem (filtros, botão da sacola no cabeçalho).
- **Sobre fundo escuro:** linho cheio com texto tinta.
- **Desabilitado:** 50% de opacidade, cursor proibido.
- **Sucesso:** ao pôr na sacola, o rótulo troca e um check desenhado (receita success-check) entra no botão.
- **Botão com seta (`BotaoSeta.astro`, classe `.botao-seta`):** o botão das ações principais. Bloco de rótulo em tinta colado a um quadrado rosé com a seta. Na hover o fundo de tinta se estende por baixo do quadrado, o quadrado vira uma pastilha recuada 4px com aro, e a seta sai pela direita e volta pela esquerda; 0,5s em `cubic-bezier(0.65, 0, 0.25, 1)`. Variantes: `claro` (linho com bloco tinta), `sm` (44px), `cheio` (largura total). Ícone troca por `icone` (whatsapp, sacola, cabide). Quebra a linha em telas de 320px em vez de vazar.

### Chips (Tamanhos e cores)
- **Tamanho:** quadrado mono de 48px, borda de tinta, fundo linho; escolhido vira tinta cheia com texto linho; sem estoque fica riscado a 40%.
- **Erro:** sem tamanho escolhido, o grupo treme (receita error-state-shake: `t-input` / `is-shaking`) e a mensagem em vermelho de recado aparece (`t-error-msg`).
- **Cor:** círculo de 44px com amostra de 32px; escolhida ganha o contorno duplo dourado.

### Cards / Containers
- **Quadro:** moldura de 1,5px de tinta, raio de 4px, fundo linho ou transparente sobre areia, 16–20px de respiro. Abre com um rótulo gótico sobre régua de tinta e um código ou contagem à direita.
- **Shadow Strategy:** nenhuma (ver Elevation & Depth).

### Inputs / Fields
- **Style:** 48px de altura, fundo linho, borda de 1,5px de tinta, quina de 3px, placeholder em cacau, cursor em ouro de caneta.
- **Focus:** contorno duplo em vez de outline; foco por teclado no resto do site é outline de 2px de tinta afastado 3px.
- **Error:** texto e moldura em vermelho de recado, peso 600.

### Navigation
- **Cabeçalho:** faixa de aviso em tinta com texto mono linho no topo; barra areia a 95% com wordmark à esquerda e, no desktop, as seções como chave rosé + nome em gótico; o item atual ganha moldura de tinta. Busca é um quadrado de 44px com borda de tinta. Régua rosé de 3px fecha o cabeçalho.
- **Menu do celular:** diálogo em areia que entra com a receita panel-reveal (`t-panel-slide`); seções em linhas com chave, nome em gótico 2rem e contagem mono, separadas por fios de tinta.
- **Barra inferior do celular:** quatro ações com ícone e rótulo gótico; atual em tinta cheia.

### Selo da peça
O componente-assinatura. Moldura 4:5 de 1,5px de tinta com passe-partout linho de 4px e foto de raio 1px; embaixo o código em mono, o nome em Geist caixa alta pequena e o preço em mono (preço cheio riscado em cacau quando há promoção). Etiqueta de desconto em mono sobre tinta no canto. Na hover, a moldura sobe 2px. Quando a peça está na sacola, o círculo de caneta dourado se desenha ao redor da moldura (0,6s, `cubic-bezier(0.22, 1, 0.36, 1)`), e leitores de tela ouvem "(na sua sacola)". Esgotado: foto em cinza a 55%, X à mão em tinta sobre a foto, código e nome riscados com traço de 1,5px, preço trocado por "Esgotado".

### Grade do catálogo
`.grade-catalogo` com `[--cols:N]` por breakpoint: as peças ficam em células de uma tabela impressa, fio de 1,5px de tinta em cima/esquerda da grade e direita/embaixo de cada célula; a célula ganha fundo linho na hover. `.grade-miuda` aperta o respiro na capa. No selo a foto é uma janela: a imagem cresce 4,5% e a segunda foto entra por um corte de baixo para cima (`clip-path`); nas peças da loja um quadrado de seta cresce ao lado do preço.

### Galeria da peça
Troca de foto por cortina: a nova entra com `clip-path` vindo do lado da navegação, descendo de 1.12 para 1 de escala; a anterior recua e escurece. 0,75s. Setas, miniaturas, teclado e arrastar no celular; contador mono `1 / 3`.

### Chave de seção
Bloco rosé de 36px (28px no cabeçalho e na legenda do mapa, 44px no "Como comprar") com a letra da seção em gótico tinta. Na seção em destaque a chave inverte para tinta com letra linho, dentro de uma faixa rosé com fios de tinta em cima e embaixo.

### Folha de pedido (sacola)
Diálogo que sobe de baixo no celular (altura total menos 40px, fio de tinta no topo) e prende à direita no desktop (até 460px, fio à esquerda). Título "Folha de pedido" em gótico 2.4rem com contagem mono, régua rosé. Cada linha: miniatura em moldura de selo (80×100), código mono, nome em gótico, detalhes em mono cacau, controles de quantidade em quadrados de 44px, preço mono à direita; linhas separadas por fio tracejado. Total em mono 1.9rem sobre fio tracejado. Rodapé linho com o botão cheio "Enviar pelo WhatsApp". O contador no cabeçalho é uma bolinha ouro claro com número mono que entra com a receita notification-badge (`t-badge`).

### Loja física (mapa)
Quadro linho em duas colunas: dados (endereço, horário, o que dá pra fazer na loja) com código L-00, régua rosé de 3px sob o título e a legenda "Araras da loja" com as mesmas chaves de seção; à direita o embed do Google Maps em moldura. O mapa e "Como chegar" só aparecem quando o endereço real está cadastrado em `/admin/config`; até lá o texto convida ao WhatsApp.

### Movimento
Saídas suaves com `cubic-bezier(0.22, 1, 0.36, 1)` em todo o sistema. Receitas transitions.dev em uso: notification-badge (contador da sacola), panel-reveal (menu), error-state-shake (tamanho obrigatório), success-check (pôr na sacola). Caneta e rota se desenham com `stroke-dashoffset`. Tudo é desligado sob `prefers-reduced-motion`.

## Do's and Don'ts

### Do:
- **Do** dar a toda peça um código de seção (letra + número de dois dígitos, J-01) em Geist Mono e mostrá-lo junto do nome.
- **Do** usar a moldura de tinta de 1,5px para separar e destacar; o contorno duplo (2,5px papel + 1,5px tinta) para estado ativo.
- **Do** marcar estado de compra com a caneta: círculo dourado para peça na sacola, X e risco à mão para esgotado.
- **Do** abrir quadros com um rótulo gótico sobre régua de tinta e o código ou contagem à direita.
- **Do** manter preços, tamanhos e quantidades em mono com números tabulares.
- **Do** manter alvos de toque de 44px e desligar caneta, painéis e tremidas sob `prefers-reduced-motion`.

### Don't:
- **Don't** usar sombra projetada ou degradê no papel; a vitrine é plana.
- **Don't** arredondar botões, campos ou quadros além de 3–4px nem fazer botões em pílula.
- **Don't** usar Bodoni Moda fora do wordmark nem usar gótico para preços.
- **Don't** pôr rosé cheio como fundo de botão ou de card; rosé é chave de seção e régua.
- **Don't** colocar uma linha pequena em caixa alta acima de um título (o rótulo é o próprio título do bloco).
- **Don't** criar selos de urgência ou prova inventada; esgotado e promoção se mostram com traço (riscado), não com faixas de alarme.
