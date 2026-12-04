import type { APIRoute } from 'astro';
import { salvarConfig } from '../../../server/config';
import { json, negarSeNaoAdmin, lerJson, tratarErro } from '../../../server/http';

export const prerender = false;

export const POST: APIRoute = async ({ request, locals }) => {
  const negado = negarSeNaoAdmin(locals);
  if (negado) return negado;
  try {
    return json({ ok: true, config: await salvarConfig(await lerJson(request, 2000)) });
  } catch (e) {
    return tratarErro(e);
  }
};
