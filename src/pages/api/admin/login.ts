import type { APIRoute } from 'astro';
import { json, lerJson, tratarErro } from '../../../server/http';
import {
  adminConfigurado,
  COOKIE_ADMIN,
  criarSessao,
  dentroDoLimite,
  ipDe,
  opcoesCookie,
  senhaCorreta,
  turnstileOk,
} from '../../../server/seguranca';
import { conferirCodigoLogin } from '../../../server/totp';

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies, clientAddress }) => {
  try {
    if (!adminConfigurado()) return json({ erro: 'Painel não configurado: defina ADMIN_PASSWORD e SESSION_SECRET.' }, 503);
    const ip = ipDe(request, clientAddress);
    // 6 tentativas a cada 15 min por IP e 30 por hora no total: inviabiliza adivinhar a senha.
    // O teto por IP sozinho não resiste a quem troca de IP a cada tentativa — por isso o teto
    // global por hora não depende do IP, e o Turnstile abaixo (se configurado) encarece
    // automatizar tentativas em massa, com IP trocando ou não.
    if (!(await dentroDoLimite('login', ip, 6, 900)) || !(await dentroDoLimite('login-1h', 'todos', 30, 3600)))
      return json({ erro: 'Muitas tentativas. Aguarde 15 minutos.' }, 429);

    // 1000 bytes não bastava: o token do Turnstile sozinho pode chegar perto de 2048.
    const { senha, codigo, captcha } = await lerJson(request, 4000);
    if (!(await turnstileOk(captcha, ip))) return json({ erro: 'Não conseguimos confirmar que você é uma pessoa. Tente de novo.' }, 400);
    // Senha E código do celular são conferidos sempre (sem revelar qual errou).
    const senhaOk = senhaCorreta(String(senha ?? ''));
    const codigoOk = await conferirCodigoLogin(String(codigo ?? ''));
    if (!senhaOk || !codigoOk) {
      await new Promise((r) => setTimeout(r, 700)); // freia tentativas em série
      return json({ erro: 'Senha ou código incorretos.' }, 401);
    }
    const s = criarSessao();
    cookies.set(COOKIE_ADMIN, s.valor, opcoesCookie(s.maxAge));
    return json({ ok: true });
  } catch (e) {
    return tratarErro(e);
  }
};
