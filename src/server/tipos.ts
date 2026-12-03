export interface Tamanho {
  nome: string;
  estoque: number;
}

export interface Cor {
  nome: string;
  hex: string;
}

export interface Produto {
  id: string;
  /** Endereço da página: /produto/<slug> */
  slug: string;
  nome: string;
  descricao: string;
  /** Preço cheio, em reais (149.9 = R$ 149,90) */
  preco: number;
  /** Se preenchido e menor que `preco`, é o preço que o cliente paga */
  precoPromocional: number | null;
  categoria: string;
  tamanhos: Tamanho[];
  cores: Cor[];
  /** Endereços das fotos (a primeira é a capa) */
  imagens: string[];
  composicao?: string;
  destaque: boolean;
  novo: boolean;
  /** false = escondido da loja (rascunho) */
  ativo: boolean;
  criadoEm: string;
}

export type StatusPedido = 'novo' | 'confirmado' | 'cancelado';

export interface ItemPedido {
  id: string;
  nome: string;
  tamanho: string;
  cor?: string;
  quantidade: number;
  /** Preço unitário gravado no momento do pedido (calculado no servidor) */
  precoUnit: number;
}

export interface Pedido {
  codigo: string;
  criadoEm: string;
  nomeCliente?: string;
  itens: ItemPedido[];
  total: number;
  status: StatusPedido;
  /** true quando o estoque já foi descontado (pedido confirmado) */
  estoqueBaixado: boolean;
  mensagem: string;
}

export interface ConfigLoja {
  whatsapp: string;
  instagram: string;
  endereco: string;
  horario: string;
  /** Texto da faixa no topo do site */
  faixa: string;
}
