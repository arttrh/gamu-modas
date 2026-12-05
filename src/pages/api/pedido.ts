import type { APIRoute } from 'astro';
import { getLoja } from '../../server/config';
import { registrar, visitanteDe } from '../../server/analitica';
import { avisarPedido } from '../../server/aviso';
import { json, lerJson, tratarErro } from '../../server/http';
import { criarPedido } from '../../server/pedidos';
import { dentroDoLimite, dentroDoTetoGlobal, ipDe, turnstileOk } from '../../server/seguranca';

export const prerender = false;

/**
 * Fecha o pedido: valida a sacola, recalcula tudo no servidor, registra e devolve o link do WhatsApp.
 * É a ÚNICA fonte do texto enviado à loja — o navegador nunca monta mensagem nem total.
 */
export const POST: APIRoute = async ({ request, clientAddress }) => {
  try {
    const ip = ipDe(request, clientAddress);
    const corpo = await lerJson(request);

    // Armadilha para robôs: o campo "site" fica escondido; humanos nunca preenchem.
    if (corpo?.site) return json({ erro: 'Não foi possível concluir.' }, 400);

    // Limites: poucos pedidos por pessoa e um teto geral por hora.
    if (!(await dentroDoLimite('pedido-10m', ip, 5, 600)) || !(await dentroDoLimite('pedido-1h', ip, 10, 3600)))
      return json({ erro: 'Muitos pedidos em pouco tempo. Aguarde alguns minutos ou fale direto com a gente.' }, 429, {
        'Retry-After': '600',
      });
    if (!(await dentroDoTetoGlobal('pedido-1h', 150, 3600)))
      return json({ erro: 'Estamos com muitos pedidos agora. Tente de novo em alguns minutos.' }, 429);

    if (!(await turnstileOk(corpo?.captcha, ip))) return json({ erro: 'Não conseguimos confirmar que você é uma pessoa. Tente de novo.' }, 400);

    const pedido = await criarPedido({ itens: corpo?.itens, nome: corpo?.nome, cupom: corpo?.cupom, entrega: corpo?.entrega });
    const loja = await getLoja();
    // Funil e aviso ao dono nunca podem derrubar o pedido
    const ua = request.headers.get('user-agent') ?? '';
    await Promise.allSettled([
      registrar({ t: Date.now(), k: 'e', e: 'pedido', v: visitanteDe(ip, ua), p: '/' }),
      avisarPedido(pedido),
    ]);
    return json({
      codigo: pedido.codigo,
      total: pedido.total,
      itens: pedido.itens,
      url: loja.linkWhatsapp(pedido.mensagem),
    });
  } catch (e) {
    return tratarErro(e);
  }
};
