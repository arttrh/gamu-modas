import type { APIRoute } from 'astro';
import { caminhoValido, cliquesDe } from '../../../server/analitica';
import { json, negarSeNaoAdmin, tratarErro } from '../../../server/http';

export const prerender = false;

export const GET: APIRoute = async ({ url, locals }) => {
  const negado = negarSeNaoAdmin(locals);
  if (negado) return negado;
  try {
    const p = caminhoValido(url.searchParams.get('p'));
    if (!p) return json({ erro: 'Página inválida.' }, 400);
    const classe = url.searchParams.get('c') === 'm' ? 'm' : 'd';
    return json(await cliquesDe(p, classe));
  } catch (e) {
    return tratarErro(e);
  }
};
