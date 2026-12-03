import type { APIRoute } from 'astro';
import { salvarConfig } from '../../../server/config';
import { json, lerJson, tratarErro } from '../../../server/http';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    return json({ ok: true, config: await salvarConfig(await lerJson(request, 2000)) });
  } catch (e) {
    return tratarErro(e);
  }
};
