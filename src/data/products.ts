import type { ImageMetadata } from 'astro';

import coleteFrente from '../assets/product-denim-vest-2.jpg';
import coleteLado from '../assets/product-denim-vest-1.jpg';
import conjuntoVermelho from '../assets/product-red-dress.jpg';

/**
 * PRODUTOS — para adicionar uma peça, copie um bloco e ajuste os campos.
 *
 * Fotos: coloque o arquivo em src/assets/, importe no topo (como acima)
 * e liste em `imagens`. Sem foto (`imagens: []`) aparece um fundo rosé.
 * Preço em reais, com ponto: 189.9 = R$ 189,90.
 */

export const categorias = ['Jeans', 'Vestidos', 'Blusas', 'Conjuntos', 'Saias'] as const;
export type Categoria = (typeof categorias)[number];

export interface Cor {
  nome: string;
  /** Cor da bolinha no seletor */
  hex: string;
}

export interface Produto {
  id: string;
  /** Endereço da página: /produto/<slug> */
  slug: string;
  nome: string;
  descricao: string;
  preco: number;
  categoria: Categoria;
  tamanhos: string[];
  cores: Cor[];
  imagens: ImageMetadata[];
  composicao?: string;
  /** Aparece em "Queridinhas da semana" na home */
  destaque: boolean;
  /** false = mostra "Esgotado" e bloqueia a compra */
  disponivel: boolean;
  novo?: boolean;
}

export const produtos: Produto[] = [
  {
    id: 'p01',
    slug: 'colete-jeans-decote-v',
    nome: 'Colete Jeans Decote V',
    descricao:
      'Colete em jeans com decote V profundo, bolso com botão e abertura frontal assimétrica. Fica lindo sozinho ou por cima de um body.',
    preco: 149.9,
    categoria: 'Jeans',
    tamanhos: ['P', 'M', 'G'],
    cores: [{ nome: 'Jeans médio', hex: '#5b7fae' }],
    imagens: [coleteFrente, coleteLado],
    composicao: '100% algodão',
    destaque: true,
    disponivel: true,
    novo: true,
  },
  {
    id: 'p02',
    slug: 'conjunto-vermelho-franzido',
    nome: 'Conjunto Vermelho Franzido',
    descricao:
      'Top tomara que caia e saia midi com franzido central e fenda. Malha com elastano que abraça o corpo sem apertar.',
    preco: 199.9,
    categoria: 'Conjuntos',
    tamanhos: ['P', 'M', 'G'],
    cores: [{ nome: 'Vermelho', hex: '#b3172b' }],
    imagens: [conjuntoVermelho],
    composicao: '92% poliéster, 8% elastano',
    destaque: true,
    disponivel: true,
    novo: true,
  },
  {
    id: 'p03',
    slug: 'calca-wide-leg-clara',
    nome: 'Calça Wide Leg Clara',
    descricao: 'Cintura alta e perna ampla do quadril à barra. Lavagem clara que combina com tudo.',
    preco: 189.9,
    categoria: 'Jeans',
    tamanhos: ['36', '38', '40', '42', '44'],
    cores: [
      { nome: 'Clara', hex: '#a9bfd8' },
      { nome: 'Média', hex: '#5b7fae' },
    ],
    imagens: [],
    composicao: '98% algodão, 2% elastano',
    destaque: true,
    disponivel: true,
  },
  {
    id: 'p04',
    slug: 'vestido-midi-linho-rose',
    nome: 'Vestido Midi Linho Rosé',
    descricao: 'Vestido midi em linho, alças finas e caimento leve. Feito pra dias quentes e fins de tarde.',
    preco: 229.9,
    categoria: 'Vestidos',
    tamanhos: ['P', 'M', 'G', 'GG'],
    cores: [
      { nome: 'Rosé', hex: '#d9ae9f' },
      { nome: 'Areia', hex: '#d8c7ad' },
      { nome: 'Preto', hex: '#221a18' },
    ],
    imagens: [],
    composicao: '55% linho, 45% viscose',
    destaque: true,
    disponivel: true,
  },
  {
    id: 'p05',
    slug: 'blusa-ombro-a-ombro',
    nome: 'Blusa Ombro a Ombro',
    descricao: 'Decote ombro a ombro com elástico e mangas bufantes. Delicada sem esforço.',
    preco: 119.9,
    categoria: 'Blusas',
    tamanhos: ['P', 'M', 'G'],
    cores: [
      { nome: 'Off-white', hex: '#f4eee4' },
      { nome: 'Preto', hex: '#221a18' },
    ],
    imagens: [],
    destaque: false,
    disponivel: true,
  },
  {
    id: 'p06',
    slug: 'saia-midi-plissada',
    nome: 'Saia Midi Plissada',
    descricao: 'Plissado fininho que balança a cada passo, cós com elástico.',
    preco: 159.9,
    categoria: 'Saias',
    tamanhos: ['P', 'M', 'G'],
    cores: [{ nome: 'Areia', hex: '#d8c7ad' }],
    imagens: [],
    destaque: false,
    disponivel: true,
  },
  {
    id: 'p07',
    slug: 'calca-mom-jeans',
    nome: 'Calça Mom Jeans',
    descricao: 'Cintura alta, quadril soltinho e barra afunilada. A queridinha de todo dia.',
    preco: 179.9,
    categoria: 'Jeans',
    tamanhos: ['36', '38', '40', '42', '44'],
    cores: [
      { nome: 'Média', hex: '#5b7fae' },
      { nome: 'Escura', hex: '#2f4566' },
    ],
    imagens: [],
    destaque: false,
    disponivel: false,
  },
  {
    id: 'p08',
    slug: 'body-canelado-preto',
    nome: 'Body Canelado Preto',
    descricao: 'Body canelado com decote quadrado. Base perfeita pra jeans, saia ou alfaiataria.',
    preco: 89.9,
    categoria: 'Blusas',
    tamanhos: ['P', 'M', 'G'],
    cores: [
      { nome: 'Preto', hex: '#221a18' },
      { nome: 'Off-white', hex: '#f4eee4' },
    ],
    imagens: [],
    destaque: false,
    disponivel: true,
  },
];

export const produtosEmDestaque = produtos.filter((p) => p.destaque);

export function produtoPorSlug(slug: string) {
  return produtos.find((p) => p.slug === slug);
}
