import type { APIRoute } from 'astro';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { json, tratarErro, negarSeNaoAdmin } from '../../../server/http';
import { env } from '../../../server/env';

export const prerender = false;

/**
 * Vídeos sobem direto do navegador para o Blob (sem passar pela função, que tem limite de 4,5 MB).
 * Esta rota só entrega a permissão de upload, e só para vídeos mp4/webm de até 150 MB.
 */
export const POST: APIRoute = async ({ request, locals }) => {
  const negado = negarSeNaoAdmin(locals);
  if (negado) return negado;
  try {
    if (!env('BLOB_READ_WRITE_TOKEN')) return json({ erro: 'Armazenamento de vídeos não configurado (Vercel Blob).' }, 503);
    const corpo = (await request.json()) as HandleUploadBody;
    const resposta = await handleUpload({
      body: corpo,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith('videos/')) throw new Error('Caminho inválido.');
        return {
          allowedContentTypes: ['video/mp4', 'video/webm'],
          maximumSizeInBytes: 150 * 1024 * 1024,
          addRandomSuffix: true,
          cacheControlMaxAge: 60 * 60 * 24 * 365,
        };
      },
    });
    return json(resposta);
  } catch (e) {
    return tratarErro(e);
  }
};
