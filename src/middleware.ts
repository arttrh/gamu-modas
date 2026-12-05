import { defineMiddleware } from 'astro:middleware';
import { env } from './server/env';
import { COOKIE_ADMIN, caminhoNormalizado, mesmaOrigem, rotaDoPainel, sessaoValida } from './server/seguranca';

const turnstile = !!env('PUBLIC_TURNSTILE_SITE_KEY');
const clarity = !!env('PUBLIC_CLARITY_ID');

const CSP = [
  "default-src 'self'",
  // Astro injeta pequenos scripts/estilos inline; o resto só do próprio domínio.
  `script-src 'self' 'unsafe-inline'${turnstile ? ' https://challenges.cloudflare.com' : ''}${clarity ? ' https://www.clarity.ms https://scripts.clarity.ms' : ''}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  `img-src 'self' data: blob: https://*.public.blob.vercel-storage.com${clarity ? ' https://*.clarity.ms https://c.bing.com' : ''}`,
  "media-src 'self' blob: https://*.public.blob.vercel-storage.com",
  // Envio direto de vídeo ao Blob (painel)
  `connect-src 'self' https://blob.vercel-storage.com https://*.public.blob.vercel-storage.com${clarity ? ' https://*.clarity.ms https://c.bing.com' : ''}`,

  // Google Maps (mapa da loja física) e, se ligado, o captcha.
  `frame-src 'self' https://www.google.com https://maps.google.com${turnstile ? ' https://challenges.cloudflare.com' : ''}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

const json = (corpo: unknown, status: number) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } });

/** Cabeçalhos de segurança em TODA resposta (inclusive 401/403 e redirecionamentos). */
function protegerResposta(resposta: Response, ehAdmin: boolean) {
  const h = resposta.headers;
  h.set('Content-Security-Policy', CSP);
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('X-Frame-Options', 'SAMEORIGIN'); // o mapa de calor do painel abre a loja num iframe do mesmo site
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  h.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()');
  h.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains');
  h.set('Cross-Origin-Opener-Policy', 'same-origin');
  h.set('Cross-Origin-Resource-Policy', 'same-site');
  h.set('X-Permitted-Cross-Domain-Policies', 'none');
  if (ehAdmin) {
    h.set('Cache-Control', 'no-store');
    h.set('X-Robots-Tag', 'noindex, nofollow');
  }
  return resposta;
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;
  // Decide pelo caminho DECODIFICADO e normalizado (ver caminhoNormalizado): `/%61dmin` também é o painel.
  const ehAdmin = rotaDoPainel(pathname);
  const ehApi = caminhoNormalizado(pathname).startsWith('/api/');
  const ehLogin = ['/admin/login', '/api/admin/login'].includes(caminhoNormalizado(pathname));

  // Escritas (POST/PUT/PATCH/DELETE) só do próprio site, em qualquer rota.
  if (!['GET', 'HEAD', 'OPTIONS'].includes(context.request.method) && !mesmaOrigem(context.request)) {
    return protegerResposta(json({ erro: 'Origem não permitida.' }, 403), ehAdmin);
  }

  context.locals.admin = sessaoValida(context.cookies.get(COOKIE_ADMIN)?.value);

  if (ehAdmin && !ehLogin && !context.locals.admin) {
    return protegerResposta(
      ehApi ? json({ erro: 'Sessão expirada. Entre de novo.' }, 401) : context.redirect('/admin/login'),
      true,
    );
  }

  return protegerResposta(await next(), ehAdmin);
});
