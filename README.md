# GAMU Modas — loja online com pedido pelo WhatsApp

Astro (SSR) + Tailwind, hospedado na Vercel. Sem pagamento no site: a cliente monta a sacola e o pedido segue pronto para o WhatsApp.

## Como funciona

- **Loja** (`/`, `/loja`, `/produto/<slug>`): catálogo, promoções, estoque por tamanho, sacola no navegador.
- **Painel** (`/admin`): produtos (criar/editar/excluir, fotos, preço, promoção, tamanhos/estoque, cores, destaque, ocultar), pedidos (confirmar baixa o estoque; cancelar devolve) e dados da loja (WhatsApp, Instagram, horário).
- **Pedido**: ao finalizar, o navegador envia só *quais peças* (id, tamanho, cor, quantidade). O servidor recalcula nome, preço, promoção, estoque e total, registra o pedido com um código (`GM-XXXXX`) e devolve o link do WhatsApp com a mensagem pronta.

## Segurança

| Risco | Proteção |
|---|---|
| Alterar preço/total antes de enviar | Preço **nunca** vem do navegador; é refeito no servidor a partir do banco. O código do pedido permite conferir no painel o valor real. |
| Spam no WhatsApp / pedidos falsos | Limite por IP (5 pedidos/10 min, 10/h), teto global (150/h), campo-armadilha para robôs, máx. 15 itens / 30 peças, validação de estoque, tamanho e cor. Captcha Turnstile opcional. |
| Invasão do painel | Senha em variável de ambiente, comparação em tempo constante, sessão assinada (HMAC) em cookie `HttpOnly` + `SameSite=Strict`, 6 tentativas/15 min por IP, expira em 8 h. |
| CSRF | Toda escrita exige `Origin` igual ao do site. |
| Upload malicioso | Valida assinatura real do arquivo (JPG/PNG/WebP), máx. 4 MB, nome aleatório; fotos do produto só aceitam endereços próprios. |
| Navegador | CSP, `X-Frame-Options`, `nosniff`, HSTS, `Referrer-Policy`, admin sem cache e `noindex`. |

> Limite inevitável: o número do WhatsApp é público, então alguém ainda pode mandar mensagem direto. O que o site garante é que **pedidos feitos pelo site** têm código e valores corretos e que o botão não pode ser usado em rajada. Mensagem sem código `GM-…` ou que não bate com o painel = não confie.

## Colocar no ar (Vercel)

1. Importe o repositório na Vercel (preset Astro).
2. **Storage → Upstash Redis** (Marketplace) e **Storage → Blob**: conecte ao projeto — as variáveis `KV_REST_API_*` e `BLOB_READ_WRITE_TOKEN` entram sozinhas.
3. Em *Environment Variables* defina `ADMIN_PASSWORD` e `SESSION_SECRET` (veja `.env.example`).
4. (Opcional) Cloudflare Turnstile: `TURNSTILE_SECRET_KEY` e `PUBLIC_TURNSTILE_SITE_KEY`.
5. Acesse `/admin`, vá em **Loja** e coloque o WhatsApp real.

Sem Redis configurado em produção o site mostra o catálogo de exemplo e o painel avisa que não consegue salvar.

## Desenvolvimento

```sh
npm install
npm run dev        # http://localhost:4321  ·  painel: /admin (senha dev: gamu-dev)
npm run build
```

Em dev os dados ficam em `.data/db.json` e as fotos em `public/uploads/` (ambos ignorados pelo git).

## Estrutura

```
src/server/   banco (kv), catálogo, pedidos, segurança, upload, config
src/pages/api/        /api/pedido, /api/catalogo, /api/admin/*
src/pages/admin/      painel
src/middleware.ts     sessão do admin, CSRF, cabeçalhos de segurança
src/data/products.ts  catálogo de EXEMPLO (só usado na 1ª vez)
```
