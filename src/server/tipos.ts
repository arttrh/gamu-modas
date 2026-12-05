export interface Tamanho {
  nome: string;
  estoque: number;
}

export interface Cor {
  nome: string;
  hex: string;
}

/** Foto ou vídeo do produto. `cor` liga a mídia a uma cor (ex.: vídeo da peça azul). */
export interface Midia {
  url: string;
  cor?: string;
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
  /** Vídeos curtos (mp4/webm), mostrados depois das fotos */
  videos?: Midia[];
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

export type TipoCupom = 'percentual' | 'valor';

export interface Cupom {
  /** Código em maiúsculas, sem espaços (é a chave) */
  codigo: string;
  tipo: TipoCupom;
  /** Percentual (1–90) ou valor em reais */
  valor: number;
  /** Compra mínima em reais (0 = sem mínimo) */
  minimo: number;
  /** Último dia de validade (AAAA-MM-DD); vazio = sem prazo */
  validade: string;
  /** Quantas vezes pode ser usado; null = sem limite */
  limite: number | null;
  usos: number;
  ativo: boolean;
  descricao?: string;
  criadoEm: string;
}

export interface EntradaAuditoria {
  quando: string;
  acao: string;
  detalhe: string;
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
  /** Cupom aplicado e o desconto em reais (o total já vem descontado) */
  cupom?: { codigo: string; desconto: number };
  mensagem: string;
  /** Como o pedido chega: entrega no endereço ou retirada na loja */
  entrega?: Entrega;
}

export interface Endereco {
  cep: string; // só dígitos
  rua: string;
  numero: string;
  complemento?: string;
  bairro: string;
  cidade: string;
  uf: string;
}
export type Entrega = { tipo: 'retirada' } | ({ tipo: 'entrega' } & Endereco);

export interface ConfigLoja {
  whatsapp: string;
  instagram: string;
  endereco: string;
  horario: string;
  /** Texto da faixa no topo do site */
  faixa: string;
}
