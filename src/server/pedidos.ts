/**
 * Pedidos. REGRA DE OURO: o navegador só informa QUAIS peças (id, tamanho, cor, quantidade).
 * Nome, preço, promoção, estoque e total são sempre recalculados aqui, a partir do banco.
 */
import { randomInt } from 'node:crypto';
import { getLoja } from './config';
import { todosProdutos, gravarTodos, ErroValidacao } from './catalogo';
import { centavos, formatarPreco, precoFinal } from '../lib/formato';
import { registrar } from './auditoria';
import { ajustarUsos, aplicarCupom, normalizarCodigo } from './cupons';
import { kv } from './kv';
import type { Entrega, ItemPedido, Pedido, StatusPedido } from './tipos';

export const MAX_LINHAS = 15;
export const MAX_POR_LINHA = 10;
export const MAX_PECAS = 30;

const ALFABETO = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // sem 0/O/1/I
const LISTA = 'gamu:pedidos';
const chavePedido = (c: string) => `gamu:pedido:${c}`;

async function novoCodigo(): Promise<string> {
  for (let i = 0; i < 5; i++) {
    const c = 'GM-' + Array.from({ length: 5 }, () => ALFABETO[randomInt(ALFABETO.length)]).join('');
    if (!(await kv.get(chavePedido(c)))) return c;
  }
  throw new Error('Não foi possível gerar o código do pedido.');
}

/** Nome do cliente: sem controle, sem símbolos que formatam o WhatsApp (*, _, ~, `). */
export function limparNome(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined;
  const s = v
    .replace(/[\u0000-\u001f\u007f*_~`<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
  return s || undefined;
}

interface EntradaItem {
  id?: unknown;
  tamanho?: unknown;
  cor?: unknown;
  quantidade?: unknown;
}

const limparTexto = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f*_~`<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max) : '';

/** Endereço de entrega: tudo conferido no servidor (o navegador só sugere). */
export function lerEntrega(v: any): Entrega {
  if (v?.tipo === 'retirada') return { tipo: 'retirada' };
  const cep = String(v?.cep ?? '').replace(/\D/g, '');
  const rua = limparTexto(v?.rua, 80);
  const numero = limparTexto(v?.numero, 12);
  const bairro = limparTexto(v?.bairro, 60);
  const cidade = limparTexto(v?.cidade, 60);
  const uf = limparTexto(v?.uf, 2).toUpperCase();
  const complemento = limparTexto(v?.complemento, 40) || undefined;
  if (cep.length !== 8) throw new ErroValidacao('Confira o CEP (8 números).');
  if (!rua || !bairro || !cidade || !/^[A-Z]{2}$/.test(uf)) throw new ErroValidacao('Preencha rua, bairro, cidade e estado.');
  if (!numero) throw new ErroValidacao('Informe o número (ou "s/n").');
  return { tipo: 'entrega', cep, rua, numero, complemento, bairro, cidade, uf };
}

export const formatarCep = (c: string) => `${c.slice(0, 5)}-${c.slice(5)}`;

export async function criarPedido(entrada: { itens?: unknown; nome?: unknown; cupom?: unknown; entrega?: unknown }): Promise<Pedido> {
  const bruto = Array.isArray(entrada.itens) ? (entrada.itens as EntradaItem[]) : [];
  if (!bruto.length) throw new ErroValidacao('Sua sacola está vazia.');
  if (bruto.length > MAX_LINHAS) throw new ErroValidacao('Muitos itens diferentes na sacola.');

  const produtos = await todosProdutos();
  const itens: ItemPedido[] = [];
  const pedidoPorTamanho = new Map<string, number>();

  for (const it of bruto) {
    const produto = produtos.find((p) => p.id === it?.id && p.ativo);
    if (!produto) throw new ErroValidacao('Uma das peças não está mais disponível. Atualize a sacola.');

    const quantidade = Number(it.quantidade);
    if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > MAX_POR_LINHA)
      throw new ErroValidacao(`Quantidade inválida para ${produto.nome}.`);

    const tam = produto.tamanhos.find((t) => t.nome === it.tamanho);
    if (!tam) throw new ErroValidacao(`Escolha um tamanho válido para ${produto.nome}.`);

    let cor: string | undefined;
    if (produto.cores.length) {
      const c = produto.cores.find((c) => c.nome === it.cor);
      if (!c) throw new ErroValidacao(`Escolha uma cor válida para ${produto.nome}.`);
      cor = c.nome;
    }

    const chave = `${produto.id}|${tam.nome}`;
    const total = (pedidoPorTamanho.get(chave) ?? 0) + quantidade;
    pedidoPorTamanho.set(chave, total);
    if (total > tam.estoque)
      throw new ErroValidacao(
        tam.estoque === 0
          ? `${produto.nome} (${tam.nome}) esgotou.`
          : `Só temos ${tam.estoque} un. de ${produto.nome} (${tam.nome}).`,
      );

    itens.push({ id: produto.id, nome: produto.nome, tamanho: tam.nome, cor, quantidade, precoUnit: precoFinal(produto) });
  }

  const pecas = itens.reduce((s, i) => s + i.quantidade, 0);
  if (pecas > MAX_PECAS) throw new ErroValidacao(`Máximo de ${MAX_PECAS} peças por pedido. Para mais, fale com a gente.`);

  const subtotal = centavos(itens.reduce((s, i) => s + i.precoUnit * i.quantidade, 0));

  // Cupom: confere e calcula o desconto aqui, nunca confia no que o navegador mandou.
  let cupom: Pedido['cupom'];
  const codigoCupom = typeof entrada.cupom === 'string' ? normalizarCodigo(entrada.cupom) : '';
  if (codigoCupom) {
    const r = await aplicarCupom(codigoCupom, subtotal);
    cupom = { codigo: r.cupom.codigo, desconto: r.desconto };
  }
  const total = centavos(subtotal - (cupom?.desconto ?? 0));

  const entrega = lerEntrega(entrada.entrega);
  const codigo = await novoCodigo();
  const nomeCliente = limparNome(entrada.nome);
  const loja = await getLoja();

  const pedido: Pedido = {
    codigo,
    criadoEm: new Date().toISOString(),
    nomeCliente,
    itens,
    total,
    status: 'novo',
    estoqueBaixado: false,
    cupom,
    mensagem: montarMensagem(codigo, itens, total, nomeCliente, loja.nome, cupom, entrega),
    entrega,
  };
  await kv.set(chavePedido(codigo), JSON.stringify(pedido));
  await kv.lpush(LISTA, codigo, 500);
  if (cupom) await ajustarUsos(cupom.codigo, 1);
  return pedido;
}

export function montarMensagem(
  codigo: string,
  itens: ItemPedido[],
  total: number,
  nome: string | undefined,
  nomeLoja: string,
  cupom?: Pedido['cupom'],
  entrega?: Entrega,
) {
  const pecas = itens.flatMap((i, n) => {
    const det = [`Tam ${i.tamanho}`, i.cor && `Cor ${i.cor}`].filter(Boolean).join(' · ');
    return [`${n + 1}. *${i.nome}*`, `    ${det} · ${i.quantidade}x · ${formatarPreco(i.precoUnit * i.quantidade)}`];
  });
  const local =
    entrega?.tipo === 'entrega'
      ? [
          '📍 *Entrega*',
          `${entrega.rua}, ${entrega.numero}${entrega.complemento ? ` – ${entrega.complemento}` : ''}`,
          `${entrega.bairro} · ${entrega.cidade}/${entrega.uf}`,
          `CEP ${formatarCep(entrega.cep)}`,
        ]
      : entrega?.tipo === 'retirada'
        ? ['🏬 *Retirada na loja*']
        : [];
  return [
    `🛍️ *Pedido ${codigo}* · ${nomeLoja}`,
    nome ? `Olá! Sou ${nome} e quero finalizar meu pedido.` : 'Olá! Quero finalizar meu pedido.',
    '',
    '*Peças*',
    ...pecas,
    '',
    ...(cupom ? [`🏷️ Cupom ${cupom.codigo}: −${formatarPreco(cupom.desconto)}`] : []),
    `💰 *Total: ${formatarPreco(total)}*`,
    '',
    ...(local.length ? [...local, ''] : []),
    entrega?.tipo === 'retirada'
      ? 'Pode me confirmar o horário para retirar e as formas de pagamento? 🙏'
      : 'Pode me passar o frete e as formas de pagamento? 🙏',
  ].join('\n');
}

// ───────── painel ─────────
export async function obterPedido(codigo: string): Promise<Pedido | null> {
  if (!/^GM-[A-Z0-9]{5}$/.test(codigo)) return null;
  const bruto = await kv.get(chavePedido(codigo));
  return bruto ? (JSON.parse(bruto) as Pedido) : null;
}

export async function listarPedidos(limite = 100): Promise<Pedido[]> {
  const codigos = await kv.lrange(LISTA, 0, limite - 1);
  const pedidos = await Promise.all(codigos.map(obterPedido));
  return pedidos.filter((p): p is Pedido => !!p);
}

/** Confirmar desconta o estoque; cancelar um pedido já confirmado devolve. */
export async function mudarStatus(codigo: string, status: StatusPedido): Promise<Pedido> {
  const pedido = await obterPedido(codigo);
  if (!pedido) throw new ErroValidacao('Pedido não encontrado.');
  if (pedido.status === status) return pedido;
  if (!['novo', 'confirmado', 'cancelado'].includes(status)) throw new ErroValidacao('Status inválido.');

  if (status === 'confirmado' && !pedido.estoqueBaixado) {
    const produtos = await todosProdutos();
    for (const i of pedido.itens) {
      const t = produtos.find((p) => p.id === i.id)?.tamanhos.find((t) => t.nome === i.tamanho);
      if (!t || t.estoque < i.quantidade)
        throw new ErroValidacao(`Estoque insuficiente de ${i.nome} (${i.tamanho}) para confirmar. Ajuste o estoque antes.`);
    }
    for (const i of pedido.itens) {
      produtos.find((p) => p.id === i.id)!.tamanhos.find((t) => t.nome === i.tamanho)!.estoque -= i.quantidade;
    }
    await gravarTodos(produtos);
    pedido.estoqueBaixado = true;
  } else if (status !== 'confirmado' && pedido.estoqueBaixado) {
    const produtos = await todosProdutos();
    for (const i of pedido.itens) {
      const t = produtos.find((p) => p.id === i.id)?.tamanhos.find((t) => t.nome === i.tamanho);
      if (t) t.estoque += i.quantidade;
    }
    await gravarTodos(produtos);
    pedido.estoqueBaixado = false;
  }

  // Cupom: cancelar devolve o uso; reativar o pedido volta a contar.
  if (pedido.cupom && (status === 'cancelado') !== (pedido.status === 'cancelado'))
    await ajustarUsos(pedido.cupom.codigo, status === 'cancelado' ? -1 : 1);

  const antes = pedido.status;
  pedido.status = status;
  await kv.set(chavePedido(codigo), JSON.stringify(pedido));
  await registrar('pedido', `${codigo}: ${antes} → ${status}`);
  return pedido;
}
