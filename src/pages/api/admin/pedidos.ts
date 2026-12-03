import type { APIRoute } from 'astro';
import { json, lerJson, tratarErro } from '../../../server/http';
import { mudarStatus } from '../../../server/pedidos';
import type { StatusPedido } from '../../../server/tipos';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const { codigo, status } = await lerJson(request, 500);
    return json({ ok: true, pedido: await mudarStatus(String(codigo), status as StatusPedido) });
  } catch (e) {
    return tratarErro(e);
  }
};
