import type { APIRoute } from 'astro';
import { ajustarEstoque, removerProduto, salvarProduto, todosProdutos } from '../../../server/catalogo';
import { json, negarSeNaoAdmin, lerJson, tratarErro } from '../../../server/http';
import { apagarFoto } from '../../../server/upload';
import { COOKIE_PRECOS, precosLiberados } from '../../../server/seguranca';

export const prerender = false;

/** Cria ou atualiza (se vier `id`). Mudar preço exige a senha de preços desbloqueada (cookie). */
export const POST: APIRoute = async ({ request, locals, cookies }) => {
  const negado = negarSeNaoAdmin(locals);
  if (negado) return negado;
  try {
    const corpo = await lerJson(request, 40_000);
    const antes = corpo?.id ? (await todosProdutos()).find((p) => p.id === corpo.id) : undefined;
    const produto = await salvarProduto(corpo, { precosLiberados: precosLiberados(cookies.get(COOKIE_PRECOS)?.value) });
    // Fotos e vídeos que saíram do produto e não são do catálogo de exemplo
    const saiu = [...(antes?.imagens ?? []), ...(antes?.videos ?? []).map((v) => v.url)].filter((u) => !produto.imagens.includes(u) && !produto.videos?.some((v) => v.url === u));
    for (const url of saiu) if (!url.startsWith('/produtos/')) await apagarFoto(url);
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

export const DELETE: APIRoute = async ({ request, locals, cookies }) => {
  const negado = negarSeNaoAdmin(locals);
  if (negado) return negado;
  try {
    const { id } = await lerJson(request, 500);
    // Excluir some com o preço da peça: também exige a senha de preços.
    if (!precosLiberados(cookies.get(COOKIE_PRECOS)?.value))
      return json({ erro: 'Para excluir produto, desbloqueie a edição de preços.', codigo: 'precos-bloqueados' }, 403);
    const removido = await removerProduto(String(id));
    for (const url of [...(removido?.imagens ?? []), ...(removido?.videos ?? []).map((v) => v.url)]) if (!url.startsWith('/produtos/')) await apagarFoto(url);
    return json({ ok: true });
  } catch (e) {
    return tratarErro(e);
  }
};
