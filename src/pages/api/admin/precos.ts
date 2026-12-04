import type { APIRoute } from 'astro';
import { registrar } from '../../../server/auditoria';
import { json, lerJson, tratarErro, negarSeNaoAdmin } from '../../../server/http';
import {
  COOKIE_PRECOS,
  criarDesbloqueioPrecos,
  dentroDoLimite,
  ipDe,
  opcoesCookie,
  precosConfigurado,
  precosLiberados,
  senhaPrecosCorreta,
} from '../../../server/seguranca';

export const prerender = false;

/** Libera por 15 minutos a edição de preços, promoções e cupons (com a senha de preços). */
export const POST: APIRoute = async ({ request, cookies, clientAddress, locals }) => {
  const negado = negarSeNaoAdmin(locals);
  if (negado) return negado;
  try {
    if (!precosConfigurado())
      return json({ erro: 'Senha de preços não configurada. Peça para definir PRECO_PASSWORD nas variáveis da Vercel.' }, 503);
    const ip = ipDe(request, clientAddress);
    if (!(await dentroDoLimite('precos', ip, 5, 900))) return json({ erro: 'Muitas tentativas. Aguarde 15 minutos.' }, 429);

    const { senha } = await lerJson(request, 1000);
    if (!senhaPrecosCorreta(String(senha ?? ''))) {
      await new Promise((r) => setTimeout(r, 700));
      await registrar('preços: senha errada', 'tentativa de desbloqueio recusada');
      return json({ erro: 'Senha de preços incorreta.' }, 401);
    }
    const d = criarDesbloqueioPrecos();
    cookies.set(COOKIE_PRECOS, d.valor, opcoesCookie(d.maxAge));
    await registrar('preços: desbloqueados', 'edição liberada por 15 minutos');
    return json({ ok: true, ateSegundos: d.maxAge });
  } catch (e) {
    return tratarErro(e);
  }
};

/** Estado atual: liberado ou não, e até quando (ms desde 1970). */
export const GET: APIRoute = async ({ cookies, locals }) => {
  const negado = negarSeNaoAdmin(locals);
  if (negado) return negado;
  const valor = cookies.get(COOKIE_PRECOS)?.value;
  const liberado = precosLiberados(valor);
  const ate = liberado ? Number(valor!.split('.')[0]) * 1000 : 0;
  return json({ liberado, ate, configurado: precosConfigurado() });
};

export const DELETE: APIRoute = async ({ cookies, locals }) => {
  const negado = negarSeNaoAdmin(locals);
  if (negado) return negado;
  cookies.set(COOKIE_PRECOS, '', opcoesCookie(0));
  return json({ ok: true });
};
