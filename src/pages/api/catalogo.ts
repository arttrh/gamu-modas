import type { APIRoute } from 'astro';
import { produtosPublicos } from '../../server/catalogo';
import { disponivel, precoFinal } from '../../lib/formato';

export const prerender = false;

/** Dados enxutos para a sacola mostrar nome/preço/foto. O preço final do pedido é sempre refeito em /api/pedido. */
export const GET: APIRoute = async () => {
  const lista = await produtosPublicos();
  const corpo = Object.fromEntries(
    lista.map((p) => [
      p.id,
      {
        nome: p.nome,
        slug: p.slug,
        preco: precoFinal(p),
        foto: p.imagens[0] ?? null,
        disponivel: disponivel(p),
        estoque: Object.fromEntries(p.tamanhos.map((t) => [t.nome, t.estoque])),
      },
    ]),
  );
  return new Response(JSON.stringify(corpo), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, s-maxage=10, stale-while-revalidate=30' },
  });
};
