import type { APIRoute } from 'astro';
import { json, tratarErro } from '../../../server/http';
import { ErroValidacao } from '../../../server/catalogo';
import { dentroDoLimite, ipDe } from '../../../server/seguranca';
import { guardarFoto, guardarVideoLocal } from '../../../server/upload';

export const prerender = false;

export const POST: APIRoute = async ({ request, clientAddress }) => {
  try {
    if (!(await dentroDoLimite('upload', ipDe(request, clientAddress), 60, 600))) return json({ erro: 'Muitos envios seguidos.' }, 429);
    const form = await request.formData();
    const arquivo = form.get('foto');
    if (!(arquivo instanceof File)) throw new ErroValidacao('Nenhuma foto enviada.');
    if (arquivo.type.startsWith('video/')) return json({ ok: true, url: await guardarVideoLocal(arquivo) });
    return json({ ok: true, url: await guardarFoto(arquivo) });
  } catch (e) {
    return tratarErro(e);
  }
};
