/**
 * Códigos de catálogo: cada categoria vira uma seção com letra (Jeans → J) e cada peça
 * ganha um número dentro da seção, pela ordem de cadastro (J-01, J-02…).
 * Puro: usado no servidor e nas páginas; o código é só para achar a peça, não entra no preço.
 */
import type { Produto } from '../server/tipos';
import { semAcento } from './formato';

export interface Secao {
  nome: string;
  letra: string;
  quantidade: number;
}

export function montarSecoes(categorias: string[], lista: Produto[]): Secao[] {
  const usadas = new Set<string>();
  return categorias.map((nome) => {
    const letras = semAcento(nome).toUpperCase().replace(/[^A-Z]/g, '');
    const letra = [...letras].find((l) => !usadas.has(l)) ?? [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].find((l) => !usadas.has(l))!;
    usadas.add(letra);
    return { nome, letra, quantidade: lista.filter((p) => p.categoria === nome).length };
  });
}

/** id da peça → código "J-01" */
export function montarCodigos(secoes: Secao[], lista: Produto[]): Map<string, string> {
  const codigos = new Map<string, string>();
  for (const s of secoes) {
    lista
      .filter((p) => p.categoria === s.nome)
      .sort((a, b) => a.criadoEm.localeCompare(b.criadoEm) || a.id.localeCompare(b.id))
      .forEach((p, i) => codigos.set(p.id, `${s.letra}-${String(i + 1).padStart(2, '0')}`));
  }
  return codigos;
}
