import type { APIRoute } from 'astro';
import { caminhoValido, cliquesDe } from '../../../server/analitica';
import { json, negarSeNaoAdmin, tratarErro } from '../../../server/http';

export const prerender = false;

export const GET: APIRoute = async ({ url, locals }) => {
  const negado = negarSeNaoAdmin(locals);
  if (negado) return negado;
  try {
    const bruto = url.searchParams.get('p') ?? '';
    const p = /^@(sacola|menu|busca)$/.test(bruto) ? bruto : caminhoValido(bruto);
    if (!p) return json({ erro: 'Página inválida.' }, 400);
    const classe = url.searchParams.get('c') === 'm' ? 'm' : 'd';
    return json(await cliquesDe(p, classe));
  } catch (e) {
    return tratarErro(e);
  }
};
