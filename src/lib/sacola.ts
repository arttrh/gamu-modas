/** Estado da sacola no navegador, persistido em localStorage. */

export interface ItemSacola {
  id: string;
  tamanho: string;
  cor?: string;
  quantidade: number;
}

const CHAVE = 'gamu:sacola:v1';
export const QUANTIDADE_MAXIMA = 10;
export const EVENTO_MUDOU = 'sacola:mudou';
export const EVENTO_ABRIR = 'sacola:abrir';

function valido(v: unknown): v is ItemSacola {
  const i = v as ItemSacola;
  return !!i && typeof i.id === 'string' && typeof i.tamanho === 'string' && Number.isInteger(i.quantidade) && i.quantidade > 0;
}

export function lerSacola(): ItemSacola[] {
  try {
    const dados = JSON.parse(localStorage.getItem(CHAVE) ?? '[]');
    return Array.isArray(dados) ? dados.filter(valido) : [];
  } catch {
    return [];
  }
}

function salvar(itens: ItemSacola[]) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(itens));
  } catch {
    // Modo privado sem storage: a sacola vale só para esta visita.
  }
  window.dispatchEvent(new CustomEvent(EVENTO_MUDOU));
}

export const chaveItem = (i: Pick<ItemSacola, 'id' | 'tamanho' | 'cor'>) =>
  `${i.id}|${i.tamanho ?? ''}|${i.cor ?? ''}`;

export function adicionarItem(novo: ItemSacola) {
  const itens = lerSacola();
  const existente = itens.find((i) => chaveItem(i) === chaveItem(novo));
  if (existente) {
    existente.quantidade = Math.min(QUANTIDADE_MAXIMA, existente.quantidade + novo.quantidade);
  } else {
    itens.push({ ...novo, quantidade: Math.min(QUANTIDADE_MAXIMA, novo.quantidade) });
  }
  salvar(itens);
  window.dispatchEvent(new CustomEvent('gamu:evento', { detail: 'sacola' })); // medição de funil
}

export function alterarQuantidade(chave: string, quantidade: number) {
  const itens = lerSacola();
  if (quantidade < 1) {
    salvar(itens.filter((i) => chaveItem(i) !== chave));
    return;
  }
  const item = itens.find((i) => chaveItem(i) === chave);
  if (item) item.quantidade = Math.min(QUANTIDADE_MAXIMA, quantidade);
  salvar(itens);
}

export function removerItem(chave: string) {
  salvar(lerSacola().filter((i) => chaveItem(i) !== chave));
}

export function limparSacola() {
  salvar([]);
}

export function abrirSacola() {
  window.dispatchEvent(new CustomEvent(EVENTO_ABRIR));
}

// Mantém abas diferentes sincronizadas.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === CHAVE) window.dispatchEvent(new CustomEvent(EVENTO_MUDOU));
  });
}
