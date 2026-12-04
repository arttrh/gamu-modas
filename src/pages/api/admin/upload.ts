import type { APIRoute } from 'astro';
import { json, limitarCorpo, negarSeNaoAdmin, tratarErro } from '../../../server/http';
import { ErroValidacao } from '../../../server/catalogo';
import { dentroDoLimite, ipDe } from '../../../server/seguranca';
import { guardarFoto, guardarVideoLocal, MAX_BYTES } from '../../../server/upload';

export const prerender = false;

export const POST: APIRoute = async ({ request, locals, clientAddress }) => {
  const negado = negarSeNaoAdmin(locals);
  if (negado) return negado;
  try {
    if (!(await dentroDoLimite('upload', ipDe(request, clientAddress), 60, 600))) return json({ erro: 'Muitos envios seguidos.' }, 429);
    // Em produção o vídeo vai direto ao Blob; só o servidor de desenvolvimento aceita vídeo grande por aqui.
    limitarCorpo(request, import.meta.env.PROD ? MAX_BYTES + 100_000 : 151 * 1024 * 1024);
    const form = await request.formData();
    const arquivo = form.get('foto');
    if (!(arquivo instanceof File)) throw new ErroValidacao('Nenhuma foto enviada.');
    if (arquivo.type.startsWith('video/')) return json({ ok: true, url: await guardarVideoLocal(arquivo) });
    return json({ ok: true, url: await guardarFoto(arquivo) });
  } catch (e) {
    return tratarErro(e);
  }
};
