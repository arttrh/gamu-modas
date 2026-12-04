/**
 * Segurança do site:
 *  - sessão do admin assinada (HMAC) em cookie HttpOnly/Strict
 *  - comparação de senha em tempo constante
 *  - limite de requisições por IP (contador no mesmo banco)
 *  - conferência de origem (CSRF) para qualquer escrita
 */
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { emProducao, env } from './env';
import { kv } from './kv';

/** Em produção usa o prefixo __Host-: o navegador só aceita o cookie com Secure, Path=/ e sem Domain (não dá para plantá-lo por subdomínio). */
export const COOKIE_ADMIN = emProducao ? '__Host-gamu_admin' : 'gamu_admin';
const DURACAO_SESSAO_S = 60 * 60 * 8;

// ───────── senha / sessão ─────────
function segredoSessao(): string | null {
  const s = env('SESSION_SECRET');
  if (s && s.length >= 32) return s;
  // Dev: segredo fixo só para facilitar. Em produção sem SESSION_SECRET o admin fica bloqueado.
  return emProducao ? null : 'segredo-apenas-para-desenvolvimento-local-0000';
}
function senhaAdmin(): string | null {
  return env('ADMIN_PASSWORD') ?? (emProducao ? null : 'gamu-dev');
}

export const adminConfigurado = () => !!segredoSessao() && !!senhaAdmin();
export const senhaPadraoDev = () => !emProducao && !env('ADMIN_PASSWORD');

const sha = (s: string) => createHash('sha256').update(s).digest();

export function senhaCorreta(tentativa: string): boolean {
  const real = senhaAdmin();
  if (!real || typeof tentativa !== 'string' || tentativa.length > 200) return false;
  return timingSafeEqual(sha(tentativa), sha(real));
}

/** A chave de assinatura inclui a senha: trocar ADMIN_PASSWORD derruba todas as sessões já emitidas. */
const assinar = (dados: string) =>
  createHmac('sha256', `${segredoSessao()}|${sha(senhaAdmin() ?? '').toString('hex')}`).update(dados).digest('base64url');

export function criarSessao(): { valor: string; maxAge: number } {
  const exp = Math.floor(Date.now() / 1000) + DURACAO_SESSAO_S;
  const dados = `${exp}.${randomBytes(12).toString('base64url')}`;
  return { valor: `${dados}.${assinar(dados)}`, maxAge: DURACAO_SESSAO_S };
}

export function sessaoValida(valor: string | undefined): boolean {
  if (!valor || !segredoSessao()) return false;
  const partes = valor.split('.');
  if (partes.length !== 3) return false;
  const dados = `${partes[0]}.${partes[1]}`;
  const esperado = Buffer.from(assinar(dados));
  const recebido = Buffer.from(partes[2]);
  if (esperado.length !== recebido.length || !timingSafeEqual(esperado, recebido)) return false;
  return Number(partes[0]) > Date.now() / 1000;
}

export const opcoesCookie = (maxAge: number) => ({
  httpOnly: true,
  secure: emProducao,
  sameSite: 'strict' as const,
  path: '/',
  maxAge,
});

/**
 * Caminho já normalizado para decidir se a rota é do painel.
 * `new URL().pathname` NÃO decodifica (`/%61dmin` continua assim), mas o roteador decodifica:
 * sem isto, `/%61dmin/pedidos` passaria pela checagem de prefixo do middleware.
 */
export function caminhoNormalizado(pathname: string): string {
  let p = pathname;
  for (let i = 0; i < 3; i++) {
    try {
      const d = decodeURIComponent(p);
      if (d === p) break;
      p = d;
    } catch {
      break; // percent-encoding inválido: segue com o que temos (e o painel trata como suspeito abaixo)
    }
  }
  return ('/' + p.replace(/\\/g, '/').split('/').filter((s) => s && s !== '.').join('/')).toLowerCase();
}

export const rotaDoPainel = (pathname: string) => {
  const p = caminhoNormalizado(pathname);
  return p === '/admin' || p.startsWith('/admin/') || p === '/api/admin' || p.startsWith('/api/admin/');
};

// ───────── limite por IP ─────────
export function ipDe(request: Request, clientAddress?: string): string {
  const ip = clientAddress || request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for')?.split(',')[0] || 'desconhecido';
  return ip.trim().slice(0, 64);
}
/** Hash do IP: guardamos só isso (privacidade) nas chaves de limite. */
const hashIp = (ip: string) => createHash('sha256').update(ip).digest('hex').slice(0, 16);

/** true = pode seguir; false = estourou o limite. */
export async function dentroDoLimite(nome: string, ip: string, max: number, janelaSegundos: number): Promise<boolean> {
  try {
    const n = await kv.incr(`gamu:rl:${nome}:${hashIp(ip)}`, janelaSegundos);
    return n <= max;
  } catch {
    // Banco fora do ar: melhor bloquear pedidos do que deixar tudo aberto.
    return false;
  }
}

/** Teto global (todos os IPs somados): barra um ataque distribuído. */
export async function dentroDoTetoGlobal(nome: string, max: number, janelaSegundos: number): Promise<boolean> {
  try {
    return (await kv.incr(`gamu:rl:${nome}:global`, janelaSegundos)) <= max;
  } catch {
    return false;
  }
}

// ───────── origem (CSRF) ─────────
/** Escritas só são aceitas se vierem do próprio site. */
export function mesmaOrigem(request: Request): boolean {
  const origem = request.headers.get('origin');
  if (!origem) return false;
  try {
    return new URL(origem).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

// ───────── Turnstile (opcional) ─────────
export const turnstileAtivo = () => !!env('TURNSTILE_SECRET_KEY');

export async function turnstileOk(token: unknown, ip: string): Promise<boolean> {
  const segredo = env('TURNSTILE_SECRET_KEY');
  if (!segredo) return true;
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: segredo, response: token, remoteip: ip }),
    });
    return ((await r.json()) as { success?: boolean }).success === true;
  } catch {
    return false;
  }
}
