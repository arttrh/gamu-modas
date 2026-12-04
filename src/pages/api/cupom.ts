import type { APIRoute } from 'astro';
import { produtosPublicos } from '../../server/catalogo';
import { json, lerJson, tratarErro } from '../../server/http';
import { aplicarCupom, normalizarCodigo } from '../../server/cupons';
import { dentroDoLimite, ipDe } from '../../server/seguranca';
import { precoFinal } from '../../lib/formato';
import { centavos } from '../../lib/formato';

export const prerender = false;

/**
 * A sacola pergunta: "esse cupom vale para essas peças?". Só devolve o desconto; o pedido refaz a conta.
 * Limite por IP para não dar para testar códigos em série.
 */
export const POST: APIRoute = async ({ request, clientAddress }) => {
  try {
    if (!(await dentroDoLimite('cupom', ipDe(request, clientAddress), 20, 600)))
      return json({ erro: 'Muitas tentativas de cupom. Aguarde alguns minutos.' }, 429);
    const corpo = await lerJson(request, 4000);
    const codigo = normalizarCodigo(corpo?.codigo);
    if (!codigo) return json({ erro: 'Digite o código do cupom.' }, 400);

    const produtos = await produtosPublicos();
    const subtotal = centavos(
      (Array.isArray(corpo?.itens) ? corpo.itens : []).reduce((soma: number, it: any) => {
        const p = produtos.find((x) => x.id === it?.id);
        const qtd = Number(it?.quantidade);
        return p && Number.isInteger(qtd) && qtd > 0 && qtd <= 10 ? soma + precoFinal(p) * qtd : soma;
      }, 0),
    );
    if (subtotal <= 0) return json({ erro: 'Sua sacola está vazia.' }, 400);

    const { cupom, desconto } = await aplicarCupom(codigo, subtotal);
    return json({ ok: true, codigo: cupom.codigo, desconto, total: centavos(subtotal - desconto) });
  } catch (e) {
    return tratarErro(e);
  }
};
