/**
 * Relatórios do painel: os mesmos números alimentam os gráficos (/admin) e as planilhas
 * (/admin/planilha e o CSV). Tudo calculado no servidor a partir dos pedidos e produtos gravados.
 *
 * Regras:
 *  - "Vendido" = pedido confirmado. Pedidos novos aparecem à parte ("em aberto").
 *  - Cancelados não contam em nada além da contagem por status.
 *  - Dias no fuso de Brasília.
 */
import { categoriasDe, todosProdutos } from './catalogo';
import { estoqueTotal, precoFinal } from '../lib/formato';
import { montarCodigos, montarSecoes } from '../lib/codigos';
import { listarPedidos } from './pedidos';
import type { Pedido, Produto } from './tipos';

export const PERIODOS = [7, 14, 30, 90, 365] as const;
export type Periodo = (typeof PERIODOS)[number];

const FUSO = 'America/Sao_Paulo';
const DIA = 86_400_000;
const chaveDia = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: FUSO });
const rotuloDia = (d: Date) => d.toLocaleDateString('pt-BR', { timeZone: FUSO, day: '2-digit', month: '2-digit' });
const r2 = (v: number) => Math.round(v * 100) / 100;

export function lerPeriodo(valor: string | null | undefined): Periodo {
  const n = Number(valor);
  return (PERIODOS as readonly number[]).includes(n) ? (n as Periodo) : 30;
}

export interface LinhaPeca {
  id: string;
  codigo: string;
  peca: string;
  secao: string;
  preco: number;
  vendidas: number;
  receita: number;
  pedidos: number;
  emAberto: number;
  estoque: number;
  ativo: boolean;
}

export interface LinhaPedido {
  codigo: string;
  data: string;
  dataISO: string;
  cliente: string;
  pecas: number;
  itens: string;
  total: number;
  status: Pedido['status'];
}

export interface LinhaEstoque {
  id: string;
  codigo: string;
  peca: string;
  secao: string;
  tamanho: string;
  estoque: number;
  preco: number;
  valorEstoque: number;
  ativo: boolean;
}

export interface LinhaDia {
  dia: string;
  dataISO: string;
  pedidos: number;
  pecas: number;
  receita: number;
  ticket: number;
  novos: number;
  cancelados: number;
}

export async function montarRelatorio(dias: Periodo = 30) {
  const [produtos, todos] = await Promise.all([todosProdutos(), listarPedidos(2000)]);
  const secoes = montarSecoes(categoriasDe(produtos), produtos);
  const codigos = montarCodigos(secoes, produtos);
  const codigo = (id: string) => codigos.get(id) ?? '—';
  const porId = new Map(produtos.map((p) => [p.id, p]));

  const agora = Date.now();
  const inicio = agora - dias * DIA;
  const dentro = (p: Pedido, de = inicio, ate = agora) => {
    const t = new Date(p.criadoEm).getTime();
    return t >= de && t < ate;
  };
  const pedidos = todos.filter((p) => dentro(p));
  const anteriores = todos.filter((p) => dentro(p, inicio - dias * DIA, inicio));
  const confirmados = pedidos.filter((p) => p.status === 'confirmado');
  const pecasDe = (p: Pedido) => p.itens.reduce((s, i) => s + i.quantidade, 0);

  // ── Resumo + comparação com o período anterior
  const resumoDe = (lista: Pedido[]) => {
    const conf = lista.filter((p) => p.status === 'confirmado');
    const receita = r2(conf.reduce((s, p) => s + p.total, 0));
    return {
      receita,
      confirmados: conf.length,
      pecas: conf.reduce((s, p) => s + pecasDe(p), 0),
      ticket: conf.length ? r2(receita / conf.length) : 0,
      total: lista.length,
      novos: lista.filter((p) => p.status === 'novo').length,
      cancelados: lista.filter((p) => p.status === 'cancelado').length,
    };
  };
  const resumo = resumoDe(pedidos);
  const anterior = resumoDe(anteriores);

  // ── Por dia (série completa, dias sem pedido = 0)
  const porDia: LinhaDia[] = Array.from({ length: dias }, (_, i) => {
    const d = new Date(agora - (dias - 1 - i) * DIA);
    const chave = chaveDia(d);
    const doDia = pedidos.filter((p) => chaveDia(new Date(p.criadoEm)) === chave);
    const conf = doDia.filter((p) => p.status === 'confirmado');
    const receita = r2(conf.reduce((s, p) => s + p.total, 0));
    return {
      dia: rotuloDia(d),
      dataISO: chave,
      pedidos: conf.length,
      pecas: conf.reduce((s, p) => s + pecasDe(p), 0),
      receita,
      ticket: conf.length ? r2(receita / conf.length) : 0,
      novos: doDia.filter((p) => p.status === 'novo').length,
      cancelados: doDia.filter((p) => p.status === 'cancelado').length,
    };
  });

  // ── Por peça
  const linhas = new Map<string, LinhaPeca>();
  const linhaDe = (id: string, nome: string) => {
    let l = linhas.get(id);
    if (!l) {
      const p = porId.get(id);
      l = {
        id,
        codigo: codigo(id),
        peca: p?.nome ?? nome,
        secao: p?.categoria ?? '—',
        preco: p ? precoFinal(p) : 0,
        vendidas: 0,
        receita: 0,
        pedidos: 0,
        emAberto: 0,
        estoque: p ? estoqueTotal(p) : 0,
        ativo: p?.ativo ?? false,
      };
      linhas.set(id, l);
    }
    return l;
  };
  for (const p of produtos) linhaDe(p.id, p.nome);
  for (const ped of pedidos) {
    const vistos = new Set<string>();
    for (const i of ped.itens) {
      const l = linhaDe(i.id, i.nome);
      if (ped.status === 'confirmado') {
        l.vendidas += i.quantidade;
        l.receita = r2(l.receita + i.precoUnit * i.quantidade);
        if (!vistos.has(i.id)) l.pedidos++;
        vistos.add(i.id);
      } else if (ped.status === 'novo') {
        l.emAberto += i.quantidade;
      }
    }
  }
  const porPeca = [...linhas.values()].sort((a, b) => b.receita - a.receita || b.vendidas - a.vendidas || a.codigo.localeCompare(b.codigo, 'pt-BR', { numeric: true }));

  // ── Por seção e por tamanho (só confirmados)
  const somar = (chave: (i: Pedido['itens'][number]) => string) => {
    const m = new Map<string, { nome: string; pecas: number; receita: number }>();
    for (const ped of confirmados)
      for (const i of ped.itens) {
        const k = chave(i);
        const a = m.get(k) ?? { nome: k, pecas: 0, receita: 0 };
        a.pecas += i.quantidade;
        a.receita = r2(a.receita + i.precoUnit * i.quantidade);
        m.set(k, a);
      }
    return [...m.values()];
  };
  const porSecao = somar((i) => porId.get(i.id)?.categoria ?? 'Outras').sort((a, b) => b.receita - a.receita);
  const ordemTam = ['PP', 'P', 'M', 'G', 'GG', 'XG', 'U'];
  const porTamanho = somar((i) => i.tamanho).sort((a, b) => {
    const ia = ordemTam.indexOf(a.nome);
    const ib = ordemTam.indexOf(b.nome);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    return a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true });
  });

  // ── Pedidos (linhas)
  const linhasPedidos: LinhaPedido[] = pedidos.map((p) => ({
    codigo: p.codigo,
    data: new Date(p.criadoEm).toLocaleString('pt-BR', { timeZone: FUSO, dateStyle: 'short', timeStyle: 'short' }),
    dataISO: p.criadoEm,
    cliente: p.nomeCliente ?? '',
    pecas: pecasDe(p),
    itens: p.itens.map((i) => `${i.quantidade}× ${codigo(i.id)} ${i.nome} (${i.tamanho}${i.cor ? `, ${i.cor}` : ''})`).join('; '),
    total: p.total,
    status: p.status,
  }));

  // ── Estoque (uma linha por tamanho)
  const estoque: LinhaEstoque[] = produtos
    .flatMap((p: Produto) =>
      p.tamanhos.map((t) => ({
        id: p.id,
        codigo: codigo(p.id),
        peca: p.nome,
        secao: p.categoria,
        tamanho: t.nome,
        estoque: t.estoque,
        preco: precoFinal(p),
        valorEstoque: r2(t.estoque * precoFinal(p)),
        ativo: p.ativo,
      })),
    )
    .sort((a, b) => a.codigo.localeCompare(b.codigo, 'pt-BR', { numeric: true }));

  return { dias, resumo, anterior, porDia, porPeca, porSecao, porTamanho, pedidos: linhasPedidos, estoque, produtos };
}

export type Relatorio = Awaited<ReturnType<typeof montarRelatorio>>;

/** Variação em % contra o período anterior (null quando não há base). */
export const variacao = (atual: number, antes: number) => (antes > 0 ? Math.round(((atual - antes) / antes) * 100) : null);

// ───────── Planilhas (abas) ─────────

export type Aba = 'pecas' | 'pedidos' | 'estoque' | 'dias';
export const ABAS: { id: Aba; nome: string }[] = [
  { id: 'pecas', nome: 'Vendas por peça' },
  { id: 'pedidos', nome: 'Pedidos' },
  { id: 'estoque', nome: 'Estoque' },
  { id: 'dias', nome: 'Por dia' },
];
export const lerAba = (v: string | null | undefined): Aba => (ABAS.some((a) => a.id === v) ? (v as Aba) : 'pecas');

export type Formato = 'texto' | 'numero' | 'dinheiro' | 'status';
export interface Coluna {
  chave: string;
  titulo: string;
  formato: Formato;
  /** soma no rodapé */
  total?: boolean;
}

export function tabela(r: Relatorio, aba: Aba): { colunas: Coluna[]; linhas: Record<string, string | number>[] } {
  switch (aba) {
    case 'pedidos':
      return {
        colunas: [
          { chave: 'codigo', titulo: 'Pedido', formato: 'texto' },
          { chave: 'data', titulo: 'Data', formato: 'texto' },
          { chave: 'cliente', titulo: 'Cliente', formato: 'texto' },
          { chave: 'pecas', titulo: 'Peças', formato: 'numero', total: true },
          { chave: 'itens', titulo: 'Itens', formato: 'texto' },
          { chave: 'total', titulo: 'Total', formato: 'dinheiro', total: true },
          { chave: 'status', titulo: 'Status', formato: 'status' },
        ],
        linhas: r.pedidos.map((p) => ({ ...p })),
      };
    case 'estoque':
      return {
        colunas: [
          { chave: 'codigo', titulo: 'Código', formato: 'texto' },
          { chave: 'peca', titulo: 'Peça', formato: 'texto' },
          { chave: 'secao', titulo: 'Seção', formato: 'texto' },
          { chave: 'tamanho', titulo: 'Tamanho', formato: 'texto' },
          { chave: 'estoque', titulo: 'Em estoque', formato: 'numero', total: true },
          { chave: 'preco', titulo: 'Preço', formato: 'dinheiro' },
          { chave: 'valorEstoque', titulo: 'Valor em estoque', formato: 'dinheiro', total: true },
          { chave: 'situacao', titulo: 'Situação', formato: 'texto' },
        ],
        linhas: r.estoque.map(({ ativo, ...e }) => ({
          ...e,
          situacao: !ativo ? 'Oculta na loja' : e.estoque === 0 ? 'Esgotado' : e.estoque <= 2 ? 'Acabando' : 'Ok',
        })),
      };
    case 'dias':
      return {
        colunas: [
          { chave: 'dataISO', titulo: 'Dia', formato: 'texto' },
          { chave: 'pedidos', titulo: 'Pedidos confirmados', formato: 'numero', total: true },
          { chave: 'pecas', titulo: 'Peças vendidas', formato: 'numero', total: true },
          { chave: 'receita', titulo: 'Receita', formato: 'dinheiro', total: true },
          { chave: 'ticket', titulo: 'Ticket médio', formato: 'dinheiro' },
          { chave: 'novos', titulo: 'Em aberto', formato: 'numero', total: true },
          { chave: 'cancelados', titulo: 'Cancelados', formato: 'numero', total: true },
        ],
        linhas: [...r.porDia].reverse().map((d) => ({ ...d, dataISO: d.dataISO.split('-').reverse().join('/') })),
      };
    default:
      return {
        colunas: [
          { chave: 'codigo', titulo: 'Código', formato: 'texto' },
          { chave: 'peca', titulo: 'Peça', formato: 'texto' },
          { chave: 'secao', titulo: 'Seção', formato: 'texto' },
          { chave: 'preco', titulo: 'Preço atual', formato: 'dinheiro' },
          { chave: 'vendidas', titulo: 'Vendidas', formato: 'numero', total: true },
          { chave: 'pedidos', titulo: 'Pedidos', formato: 'numero', total: true },
          { chave: 'receita', titulo: 'Receita', formato: 'dinheiro', total: true },
          { chave: 'emAberto', titulo: 'Em aberto', formato: 'numero', total: true },
          { chave: 'estoque', titulo: 'Estoque', formato: 'numero', total: true },
        ],
        linhas: r.porPeca.map(({ ativo: _, ...p }) => ({ ...p })),
      };
  }
}

/** CSV que abre certo no Excel/Google Planilhas em português: ";" e BOM UTF-8. */
export function paraCSV(colunas: Coluna[], linhas: Record<string, string | number>[]) {
  const celula = (v: string | number | undefined, f: Formato) => {
    if (v === undefined || v === null) return '';
    if (typeof v === 'number') return f === 'numero' ? String(v) : v.toFixed(2).replace('.', ',');
    const t = String(v);
    // evita fórmulas injetadas (=, +, -, @) ao abrir no Excel
    const seguro = /^[=+\-@]/.test(t) ? `'${t}` : t;
    return /[;"\n]/.test(seguro) ? `"${seguro.replace(/"/g, '""')}"` : seguro;
  };
  const cab = colunas.map((c) => celula(c.titulo, 'texto')).join(';');
  const corpo = linhas.map((l) => colunas.map((c) => celula(l[c.chave], c.formato)).join(';'));
  return '﻿' + [cab, ...corpo].join('\r\n');
}
