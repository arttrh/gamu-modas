/** Formatação e regras de preço/estoque (puras, usadas no servidor e nas páginas). */
import type { Produto } from '../server/tipos';

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const formatarPreco = (valor: number) => brl.format(valor).replace(/ /g, ' ');

export const precoFinal = (p: Pick<Produto, 'preco' | 'precoPromocional'>) =>
  p.precoPromocional != null && p.precoPromocional > 0 && p.precoPromocional < p.preco ? p.precoPromocional : p.preco;

export const emPromocao = (p: Pick<Produto, 'preco' | 'precoPromocional'>) => precoFinal(p) < p.preco;

export const percentualDesconto = (p: Pick<Produto, 'preco' | 'precoPromocional'>) =>
  emPromocao(p) ? Math.round((1 - precoFinal(p) / p.preco) * 100) : 0;

export const estoqueTotal = (p: Pick<Produto, 'tamanhos'>) => p.tamanhos.reduce((s, t) => s + t.estoque, 0);
export const disponivel = (p: Produto) => p.ativo && estoqueTotal(p) > 0;

/** Arredonda para centavos (evita 0.1+0.2). */
export const centavos = (v: number) => Math.round(v * 100) / 100;

export const semAcento = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

export const slugify = (s: string) =>
  semAcento(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
