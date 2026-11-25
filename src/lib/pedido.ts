/** Funções puras do pedido — usadas no navegador e testáveis isoladamente. */

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function formatarPreco(valor: number) {
  // Intl usa espaço não separável; normalizamos para espaço comum (mensagem do WhatsApp).
  return brl.format(valor).replace(/ /g, ' ');
}

export interface LinhaPedido {
  nome: string;
  preco: number;
  quantidade: number;
  tamanho?: string;
  cor?: string;
}

export function totalPedido(linhas: LinhaPedido[]) {
  return linhas.reduce((soma, l) => soma + l.preco * l.quantidade, 0);
}

export function mensagemWhatsapp(linhas: LinhaPedido[], nomeCliente?: string, nomeLoja = 'GAMU Modas') {
  const nome = nomeCliente?.trim();
  const abertura = nome
    ? `Olá, ${nomeLoja}! Meu nome é ${nome} e quero fazer este pedido:`
    : `Olá, ${nomeLoja}! Quero fazer este pedido:`;

  const itens = linhas.map((l) => {
    const detalhes = [l.tamanho && `Tam ${l.tamanho}`, l.cor && `Cor ${l.cor}`].filter(Boolean).join(', ');
    return `${l.quantidade}x ${l.nome}${detalhes ? ` — ${detalhes}` : ''} — ${formatarPreco(l.preco * l.quantidade)}`;
  });

  return [
    abertura,
    '',
    ...itens,
    '',
    `*Total: ${formatarPreco(totalPedido(linhas))}*`,
    '',
    'Pode me passar o frete e as formas de pagamento?',
  ].join('\n');
}
