# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Mulheres de público amplo, sem um perfil dominante: tanto a jovem de 18–30 anos que descobre as peças pelo Instagram e compra pelo celular, quanto a mulher de 25–45 anos que procura jeans com bom caimento e valoriza ajuda com tamanho. As clientes moram na mesma cidade/região da loja.

A dona da loja (uma pessoa, não técnica) usa o painel `/admin` no celular e no computador para cadastrar peças, fotos, preço, promoção e estoque, e para conferir pedidos.

## Product Purpose

Loja online da GAMU Modas, marca de jeans e moda feminina. A cliente escolhe peças (tamanho, cor, quantidade), monta a sacola e fecha o pedido pelo WhatsApp da loja, onde combina frete e pagamento. Sucesso: a cliente chega ao WhatsApp com um pedido válido e com o valor correto; a dona confirma o pedido e o estoque se ajusta.

## Positioning

Loja de bairro com vitrine online: atendimento de pessoa para pessoa no WhatsApp, sem cadastro nem pagamento no site, e estoque real por tamanho mantido pela própria dona.

## Operating Context

- A compra termina no WhatsApp: o servidor gera um código de pedido (`GM-XXXXX`) e a mensagem com itens e total recalculados.
- Entrega só na cidade/região (entrega local ou retirada na loja física); frete é combinado no WhatsApp.
- Pagamento (Pix ou cartão) é combinado no WhatsApp; ainda não há gateway no site.
- A dona confirma pedidos no painel; confirmar desconta o estoque, cancelar devolve.

## Capabilities and Constraints

- Stack existente: Astro (SSR) + Tailwind v4 na Vercel, com ilhas React; Upstash Redis (dados) e Vercel Blob (fotos).
- Catálogo pequeno (dezenas de peças), estoque por tamanho, cores opcionais, preço promocional opcional, selos "Novo" e "Destaque".
- Segurança é requisito: preço e total nunca vêm do navegador; limite de pedidos por IP; painel com senha.
- Número real do WhatsApp: definido; a dona configura no painel (`/admin/config`), não fica no código.
- Indefinido: domínio próprio e gateway de pagamento futuro.

## Brand Commitments

- Nome: GAMU Modas. Logo atual (`src/assets/logo.jpg`, wordmark GAMU em Bodoni + MODAS em Jost light) não muda.
- Paleta rosé/dourado atual não muda (tokens em `src/styles/global.css`: linho, areia, rosé, ouro, tinta, cacau).
- Slogan não muda: "Jeans é sempre uma boa ideia".
- Voz: português do Brasil, próxima e direta ("a gente", "pra você").

## Evidence on Hand

- Fotos reais: colete jeans (2), conjunto vermelho (1), guia de tipos de jeans, logo (`src/assets/`, `public/produtos/`).
- Existem fotos novas reais das peças (a dona vai enviar/cadastrar pelo painel). Até chegarem, a maioria das peças de exemplo segue sem foto.
- Existem números reais da loja (ex.: seguidores, pedidos entregues, tempo de loja). Os valores ainda não foram passados: usar só depois que a dona informar, com a fonte.
- Existe loja física com endereço (aparece no rodapé via painel). Pode ser usada como prova e como opção de retirada/provar.
- Não há depoimentos de clientes nem avaliações, prêmios ou imprensa. Não inventar nenhum, nem números.

## Product Principles

1. Uma peça de cada vez: mostrar poucas peças com presença, em vez de encher a tela.
2. Cada tela leva à próxima ação de compra (escolher tamanho, pôr na sacola, finalizar no WhatsApp).
3. Verdade antes de persuasão: estoque, preço e promoção reais; sem urgência falsa.
4. O painel é ferramenta: rápido de usar no celular, sem enfeite.

## Accessibility & Inclusion

Uso majoritário no celular. Respeitar `prefers-reduced-motion`, áreas de toque de 44px e contraste legível sobre os tons rosé.
