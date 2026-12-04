import { defineMiddleware } from 'astro:middleware';
import { env } from './server/env';
import { COOKIE_ADMIN, mesmaOrigem, sessaoValida } from './server/seguranca';

const turnstile = !!env('PUBLIC_TURNSTILE_SITE_KEY');

const CSP = [
  "default-src 'self'",
  // Astro injeta pequenos scripts/estilos inline; o resto só do próprio domínio.
  `script-src 'self' 'unsafe-inline'${turnstile ? ' https://challenges.cloudflare.com' : ''}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob: https://*.public.blob.vercel-storage.com",
  "media-src 'self' blob: https://*.public.blob.vercel-storage.com",
  // Envio direto de vídeo ao Blob (painel)
  "connect-src 'self' https://blob.vercel-storage.com https://*.public.blob.vercel-storage.com",

  // Google Maps (mapa da loja física) e, se ligado, o captcha.
  `frame-src https://www.google.com https://maps.google.com${turnstile ? ' https://challenges.cloudflare.com' : ''}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const json = (corpo: unknown, status: number) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } });

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;
  const ehAdmin = pathname.startsWith('/admin') || pathname.startsWith('/api/admin');
  const ehApi = pathname.startsWith('/api/');
  const ehLogin = pathname === '/admin/login' || pathname === '/api/admin/login';

  // Escritas (POST/PUT/PATCH/DELETE) só do próprio site, em qualquer rota.
  if (!['GET', 'HEAD', 'OPTIONS'].includes(context.request.method) && !mesmaOrigem(context.request)) {
    return json({ erro: 'Origem não permitida.' }, 403);
  }

  context.locals.admin = sessaoValida(context.cookies.get(COOKIE_ADMIN)?.value);

  if (ehAdmin && !ehLogin && !context.locals.admin) {
    return ehApi ? json({ erro: 'Sessão expirada. Entre de novo.' }, 401) : context.redirect('/admin/login');
  }

  const resposta = await next();

  // Cabeçalhos de segurança
  resposta.headers.set('Content-Security-Policy', CSP);
  resposta.headers.set('X-Content-Type-Options', 'nosniff');
  resposta.headers.set('X-Frame-Options', 'DENY');
  resposta.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  resposta.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  resposta.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains');
  if (ehAdmin) {
    resposta.headers.set('Cache-Control', 'no-store');
    resposta.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  return resposta;
});
