import type { APIRoute } from 'astro';
import { json, lerJson, negarSeNaoAdmin, tratarErro } from '../../../server/http';
import { dentroDoLimite, ipDe } from '../../../server/seguranca';
import { passoValido } from '../../../server/totp';

export const prerender = false;

/** Confere se o app do celular já gera os códigos certos para um segredo novo (antes de ele ir para a Vercel). */
export const POST: APIRoute = async ({ request, locals, clientAddress }) => {
  const negado = negarSeNaoAdmin(locals);
  if (negado) return negado;
  try {
    if (!(await dentroDoLimite('totp-teste', ipDe(request, clientAddress), 20, 900))) return json({ erro: 'Muitas tentativas.' }, 429);
    const { segredo, codigo } = await lerJson(request, 500);
    return json({ ok: passoValido(String(segredo ?? ''), String(codigo ?? '').replace(/\s/g, '')) !== null });
  } catch (e) {
    return tratarErro(e);
  }
};
