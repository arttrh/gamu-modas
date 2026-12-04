import type { APIRoute } from 'astro';
import { ajustarEstoque, removerProduto, salvarProduto, todosProdutos } from '../../../server/catalogo';
import { json, negarSeNaoAdmin, lerJson, tratarErro } from '../../../server/http';
import { apagarFoto } from '../../../server/upload';

export const prerender = false;

/** Cria ou atualiza (se vier `id`). */
export const POST: APIRoute = async ({ request, locals }) => {
  const negado = negarSeNaoAdmin(locals);
  if (negado) return negado;
  try {
    const corpo = await lerJson(request, 40_000);
    const antes = corpo?.id ? (await todosProdutos()).find((p) => p.id === corpo.id) : undefined;
    const produto = await salvarProduto(corpo);
    // Fotos que saíram do produto e não são do catálogo de exemplo
    for (const url of antes?.imagens ?? []) if (!produto.imagens.includes(url) && !url.startsWith('/produtos/')) await apagarFoto(url);
    return json({ ok: true, produto });
  } catch (e) {
    return tratarErro(e);
  }
};

/** Ajuste rápido de estoque: { id, tamanho, estoque } */
export const PATCH: APIRoute = async ({ request, locals }) => {
  const negado = negarSeNaoAdmin(locals);
  if (negado) return negado;
  try {
    const { id, tamanho, estoque } = await lerJson(request, 1000);
    const p = await ajustarEstoque(String(id), String(tamanho), Number(estoque));
    return json({ ok: true, produto: p });
  } catch (e) {
    return tratarErro(e);
  }
};

export const DELETE: APIRoute = async ({ request, locals }) => {
  const negado = negarSeNaoAdmin(locals);
  if (negado) return negado;
  try {
    const { id } = await lerJson(request, 500);
    const removido = await removerProduto(String(id));
    for (const url of removido?.imagens ?? []) if (!url.startsWith('/produtos/')) await apagarFoto(url);
    return json({ ok: true });
  } catch (e) {
    return tratarErro(e);
  }
};
