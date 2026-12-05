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
} from '../../../server/seguranca';
import { conferirCodigoLogin } from '../../../server/totp';

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies, clientAddress }) => {
  try {
    if (!adminConfigurado()) return json({ erro: 'Painel não configurado: defina ADMIN_PASSWORD e SESSION_SECRET.' }, 503);
    const ip = ipDe(request, clientAddress);
    // 6 tentativas a cada 15 min por IP e 30 por hora no total: inviabiliza adivinhar a senha.
    if (!(await dentroDoLimite('login', ip, 6, 900)) || !(await dentroDoLimite('login-1h', 'todos', 30, 3600)))
      return json({ erro: 'Muitas tentativas. Aguarde 15 minutos.' }, 429);

    const { senha, codigo } = await lerJson(request, 1000);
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
