/**
 * Cupons de desconto. O desconto é sempre calculado aqui, no servidor, a partir do subtotal real do pedido.
 * Criar, mudar ou apagar cupom exige a senha de preços (feito na rota do admin).
 */
import { centavos, formatarPreco } from '../lib/formato';
import { ErroValidacao } from './catalogo';
import { kv } from './kv';
import type { Cupom } from './tipos';

const CHAVE = 'gamu:cupons';
const hoje = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });

export const normalizarCodigo = (v: unknown) =>
  String(v ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 20);

export async function listarCupons(): Promise<Cupom[]> {
  try {
    const bruto = await kv.get(CHAVE);
    return bruto ? (JSON.parse(bruto) as Cupom[]) : [];
  } catch {
    return [];
  }
}

async function gravar(lista: Cupom[]) {
  await kv.set(CHAVE, JSON.stringify(lista));
}

const numero = (v: unknown, campo: string, min: number, max: number) => {
  const n = typeof v === 'number' ? v : Number(String(v ?? '').replace(',', '.'));
  if (!Number.isFinite(n) || n < min || n > max) throw new ErroValidacao(`${campo} inválido.`);
  return n;
};

/** Valida a entrada do painel. Não grava nada. */
export function validarCupom(entrada: any, existente: Cupom | undefined, todos: Cupom[]): Cupom {
  const codigo = normalizarCodigo(entrada?.codigo);
  if (codigo.length < 3) throw new ErroValidacao('Código do cupom: use de 3 a 20 letras ou números.');
  if (todos.some((c) => c.codigo === codigo && c.codigo !== existente?.codigo)) throw new ErroValidacao(`Já existe um cupom ${codigo}.`);

  const tipo = entrada?.tipo === 'valor' ? 'valor' : entrada?.tipo === 'percentual' ? 'percentual' : null;
  if (!tipo) throw new ErroValidacao('Escolha se o desconto é em porcentagem ou em valor.');
  const valor = tipo === 'percentual' ? numero(entrada.valor, 'Porcentagem', 1, 90) : centavos(numero(entrada.valor, 'Valor do desconto', 0.01, 100_000));
  const minimo = entrada?.minimo === '' || entrada?.minimo == null ? 0 : centavos(numero(entrada.minimo, 'Compra mínima', 0, 100_000));

  const validade = typeof entrada?.validade === 'string' ? entrada.validade.trim() : '';
  if (validade && !/^\d{4}-\d{2}-\d{2}$/.test(validade)) throw new ErroValidacao('Validade inválida.');

  let limite: number | null = null;
  if (entrada?.limite !== '' && entrada?.limite != null) limite = Math.floor(numero(entrada.limite, 'Limite de usos', 1, 100_000));

  const descricao = typeof entrada?.descricao === 'string' ? entrada.descricao.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 80) : '';

  return {
    codigo,
    tipo,
    valor,
    minimo,
    validade,
    limite,
    usos: existente?.usos ?? 0,
    ativo: entrada?.ativo !== false,
    descricao: descricao || undefined,
    criadoEm: existente?.criadoEm ?? new Date().toISOString(),
  };
}

export async function salvarCupom(entrada: any, existenteCodigo?: string): Promise<{ cupom: Cupom; anterior?: Cupom }> {
  const todos = await listarCupons();
  const anterior = existenteCodigo ? todos.find((c) => c.codigo === existenteCodigo) : undefined;
  if (existenteCodigo && !anterior) throw new ErroValidacao('Cupom não encontrado.');
  const cupom = validarCupom(entrada, anterior, todos);
  const lista = anterior ? todos.map((c) => (c.codigo === anterior.codigo ? cupom : c)) : [cupom, ...todos];
  await gravar(lista);
  return { cupom, anterior };
}

export async function removerCupom(codigo: string): Promise<Cupom | undefined> {
  const todos = await listarCupons();
  const alvo = todos.find((c) => c.codigo === normalizarCodigo(codigo));
  if (alvo) await gravar(todos.filter((c) => c.codigo !== alvo.codigo));
  return alvo;
}

/** Confere o cupom para um subtotal e devolve o desconto em reais. Lança ErroValidacao com a mensagem para a cliente. */
export async function aplicarCupom(codigoBruto: string, subtotal: number): Promise<{ cupom: Cupom; desconto: number }> {
  const codigo = normalizarCodigo(codigoBruto);
  const cupom = (await listarCupons()).find((c) => c.codigo === codigo);
  if (!cupom) throw new ErroValidacao('Esse cupom não existe. Confira o código.');
  if (!cupom.ativo) throw new ErroValidacao('Esse cupom não está valendo.');
  if (cupom.validade && hoje() > cupom.validade) throw new ErroValidacao('Esse cupom já venceu.');
  if (cupom.limite !== null && cupom.usos >= cupom.limite) throw new ErroValidacao('Esse cupom já atingiu o limite de usos.');
  if (cupom.minimo > 0 && subtotal < cupom.minimo) throw new ErroValidacao(`Esse cupom vale para compras a partir de ${formatarPreco(cupom.minimo)}.`);

  const bruto = cupom.tipo === 'percentual' ? (subtotal * cupom.valor) / 100 : cupom.valor;
  const desconto = Math.min(centavos(bruto), subtotal);
  return { cupom, desconto: centavos(desconto) };
}

/** Soma (+1) ou devolve (-1) um uso. Leitura e gravação simples: suficiente para uma loja deste porte. */
export async function ajustarUsos(codigo: string, delta: 1 | -1): Promise<void> {
  const todos = await listarCupons();
  const c = todos.find((x) => x.codigo === codigo);
  if (!c) return;
  c.usos = Math.max(0, c.usos + delta);
  await gravar(todos);
}
