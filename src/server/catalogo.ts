import { conferirNomeTom } from '../lib/cores';
import { produtosExemplo } from '../data/products';
import { centavos, slugify } from '../lib/formato';
import { registrar } from './auditoria';
import { bancoGravavel, kv } from './kv';
import type { Cor, Midia, Produto, Tamanho } from './tipos';

const CHAVE = 'gamu:produtos';
export const CATEGORIAS_SUGERIDAS = ['Jeans', 'Vestidos', 'Blusas', 'Conjuntos', 'Saias', 'Acessórios'];

export async function todosProdutos(): Promise<Produto[]> {
  try {
    const bruto = await kv.get(CHAVE);
    if (bruto) return JSON.parse(bruto) as Produto[];
  } catch (e) {
    console.error('catalogo: falha ao ler', e);
    return produtosExemplo;
  }
  // Primeira vez: grava o catálogo de exemplo para a dona já poder editar.
  if (bancoGravavel()) await kv.set(CHAVE, JSON.stringify(produtosExemplo)).catch(() => {});
  return produtosExemplo;
}

/** Só o que o cliente pode ver. */
// Uma página da loja pede o catálogo várias vezes (cabeçalho, rodapé, conteúdo): em vez de ir ao
// banco a cada uma, reaproveita a mesma leitura por alguns segundos. Pedidos e o painel NÃO usam
// isto (leem direto do banco), então estoque e preço na hora de comprar continuam exatos.
let memoPublico: { ate: number; p: Promise<Produto[]> } | null = null;
export async function produtosPublicos() {
  if (!memoPublico || memoPublico.ate < Date.now()) {
    const p = todosProdutos().then((l) => l.filter((x) => x.ativo));
    memoPublico = { ate: Date.now() + 3000, p };
    p.catch(() => (memoPublico = null));
  }
  return memoPublico.p;
}

export const produtoPorSlug = async (slug: string) => (await produtosPublicos()).find((p) => p.slug === slug);

async function gravar(lista: Produto[]) {
  if (!bancoGravavel()) throw new Error('Banco de dados não configurado.');
  await kv.set(CHAVE, JSON.stringify(lista));
  memoPublico = null;
}

export async function gravarTodos(lista: Produto[]) {
  await gravar(lista);
}

// ─────────── validação ───────────
const HEX = /^#[0-9a-f]{6}$/i;
/** Só aceitamos fotos hospedadas por nós (uploads do admin) — nunca endereços arbitrários. */
const FOTO_OK = /^(\/uploads\/|\/produtos\/|https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/)[\w./%~-]+$/i;

export class ErroValidacao extends Error {}

/** Ação que o usuário não pode fazer agora (ex.: mudar preço sem a senha de preços). */
export class ErroPermissao extends Error {
  constructor(
    mensagem: string,
    public codigo: string,
  ) {
    super(mensagem);
  }
}

/** Vídeo: mp4/webm hospedado por nós (Blob em produção, /uploads em dev). */
const VIDEO_OK = /^(\/uploads\/|https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/)[\w./%~-]+\.(mp4|webm)$/i;

/** Preços e promoções: qualquer mudança aqui exige a senha de preços. */
export const CAMPOS_DE_PRECO = ['preco', 'precoPromocional'] as const;

function txt(v: unknown, campo: string, max: number, obrigatorio = true) {
  const s = typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim() : '';
  if (obrigatorio && !s) throw new ErroValidacao(`Preencha: ${campo}.`);
  return s.slice(0, max);
}

const chaveSecao = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '').replace(/s$/, '');

/** Seção da peça: reaproveita uma existente (sem diferenciar maiúscula, acento ou plural) e só cria nova com nome limpo. */
export function normalizarSecao(entrada: unknown, todos: Produto[]): string {
  const bruto = txt(entrada, 'seção', 40).replace(/\s+/g, ' ');
  const chave = chaveSecao(bruto);
  const igual = [...CATEGORIAS_SUGERIDAS, ...todos.map((p) => p.categoria)].find((c) => chave && chaveSecao(c) === chave);
  if (igual) return igual;
  if (bruto.length < 3 || bruto.length > 24 || !/^[\p{L} ]+$/u.test(bruto))
    throw new ErroValidacao('Nome da seção: só letras, de 3 a 24 caracteres (ex.: Vestidos, Moda praia). Números e símbolos não.');
  return bruto.charAt(0).toUpperCase() + bruto.slice(1).toLowerCase();
}

function dinheiro(v: unknown, campo: string) {
  const n = typeof v === 'number' ? v : Number(String(v ?? '').replace(',', '.'));
  if (!Number.isFinite(n) || n <= 0 || n > 100_000) throw new ErroValidacao(`${campo} inválido.`);
  return centavos(n);
}

export function validarProduto(entrada: any, existente?: Produto, todos: Produto[] = []): Produto {
  const nome = txt(entrada?.nome, 'nome', 80);
  const preco = dinheiro(entrada?.preco, 'Preço');
  let precoPromocional: number | null = null;
  if (entrada?.precoPromocional !== '' && entrada?.precoPromocional != null) {
    precoPromocional = dinheiro(entrada.precoPromocional, 'Preço promocional');
    if (precoPromocional >= preco) throw new ErroValidacao('O preço promocional precisa ser menor que o preço normal.');
  }

  const vistos = new Set<string>();
  const tamanhos: Tamanho[] = (Array.isArray(entrada?.tamanhos) ? entrada.tamanhos : []).slice(0, 16).map((t: any) => {
    const nome = txt(t?.nome, 'nome do tamanho', 8).toUpperCase();
    if (vistos.has(nome)) throw new ErroValidacao(`Tamanho repetido: ${nome}.`);
    vistos.add(nome);
    const estoque = Number(t?.estoque);
    if (!Number.isInteger(estoque) || estoque < 0 || estoque > 9999) throw new ErroValidacao(`Estoque inválido no tamanho ${nome}.`);
    return { nome, estoque };
  });
  if (!tamanhos.length) throw new ErroValidacao('Adicione ao menos um tamanho (use "Único" se a peça não tem tamanho).');

  const cores: Cor[] = (Array.isArray(entrada?.cores) ? entrada.cores : []).slice(0, 12).map((c: any) => {
    const hex = typeof c?.hex === 'string' && HEX.test(c.hex) ? c.hex.toLowerCase() : '#cccccc';
    const nome = txt(c?.nome, 'nome da cor', 30);
    const erro = conferirNomeTom(nome, hex);
    if (erro) throw new ErroValidacao(erro);
    return { nome, hex };
  });

  const imagens: string[] = (Array.isArray(entrada?.imagens) ? entrada.imagens : [])
    .filter((u: unknown): u is string => typeof u === 'string' && FOTO_OK.test(u))
    .slice(0, 8);

  // Vídeo: a cor (se houver) precisa existir entre as cores do produto.
  const nomesCores = new Set(cores.map((c) => c.nome));
  const videos: Midia[] = (Array.isArray(entrada?.videos) ? entrada.videos : [])
    .filter((v: any) => typeof v?.url === 'string' && VIDEO_OK.test(v.url))
    .slice(0, 6)
    .map((v: any) => ({ url: v.url as string, ...(typeof v.cor === 'string' && nomesCores.has(v.cor) ? { cor: v.cor } : {}) }));

  const id = existente?.id ?? `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  let slug = existente?.slug ?? (slugify(nome) || id);
  if (!existente) {
    const base = slug;
    for (let i = 2; todos.some((p) => p.slug === slug); i++) slug = `${base}-${i}`;
  }

  return {
    id,
    slug,
    nome,
    descricao: txt(entrada?.descricao, 'descrição', 1200, false),
    preco,
    precoPromocional,
    categoria: normalizarSecao(entrada?.categoria, todos),
    tamanhos,
    cores,
    imagens,
    videos,
    composicao: txt(entrada?.composicao, 'composição', 120, false) || undefined,
    destaque: !!entrada?.destaque,
    novo: !!entrada?.novo,
    ativo: entrada?.ativo !== false,
    criadoEm: existente?.criadoEm ?? new Date().toISOString(),
  };
}

const reais = (v: number | null | undefined) => (v == null ? '—' : `R$ ${v.toFixed(2).replace('.', ',')}`);

/**
 * Cria ou atualiza. Se algum preço/promoção mudar (ou for produto novo) e a senha de preços
 * não estiver liberada, recusa. Toda mudança relevante vai para o histórico.
 */
export async function salvarProduto(entrada: any, opcoes: { precosLiberados: boolean }): Promise<Produto> {
  const todos = await todosProdutos();
  const existente = entrada?.id ? todos.find((p) => p.id === entrada.id) : undefined;
  if (entrada?.id && !existente) throw new ErroValidacao('Produto não encontrado.');
  const produto = validarProduto(entrada, existente, todos);

  const mudouPreco = !existente || CAMPOS_DE_PRECO.some((c) => existente[c] !== produto[c]);
  if (mudouPreco && !opcoes.precosLiberados)
    throw new ErroPermissao('Para mudar preço ou promoção, desbloqueie a edição de preços.', 'precos-bloqueados');

  const lista = existente ? todos.map((p) => (p.id === produto.id ? produto : p)) : [produto, ...todos];
  await gravar(lista);

  if (!existente) await registrar('produto criado', `${produto.nome} · ${reais(produto.preco)}`);
  else {
    if (mudouPreco)
      await registrar('preço alterado', `${produto.nome}: ${reais(existente.preco)} → ${reais(produto.preco)}, promoção ${reais(existente.precoPromocional)} → ${reais(produto.precoPromocional)}`);
    const outras = ['nome', 'categoria', 'ativo', 'destaque', 'novo'] as const;
    const trocou = outras.filter((c) => existente[c] !== produto[c]);
    if (trocou.length) await registrar('produto editado', `${produto.nome}: ${trocou.join(', ')}`);
    if (JSON.stringify(existente.tamanhos) !== JSON.stringify(produto.tamanhos)) await registrar('estoque/tamanhos', produto.nome);
    if (existente.imagens.length !== produto.imagens.length || existente.videos?.length !== produto.videos?.length)
      await registrar('fotos/vídeos', `${produto.nome}: ${produto.imagens.length} foto(s), ${produto.videos?.length ?? 0} vídeo(s)`);
  }
  return produto;
}

export async function removerProduto(id: string): Promise<Produto | undefined> {
  const todos = await todosProdutos();
  const alvo = todos.find((p) => p.id === id);
  if (alvo) {
    await gravar(todos.filter((p) => p.id !== id));
    await registrar('produto excluído', alvo.nome);
  }
  return alvo;
}

/** Ajuste rápido de estoque de um tamanho (tela de lista). */
export async function ajustarEstoque(id: string, tamanho: string, estoque: number) {
  if (!Number.isInteger(estoque) || estoque < 0 || estoque > 9999) throw new ErroValidacao('Estoque inválido.');
  const todos = await todosProdutos();
  const p = todos.find((x) => x.id === id);
  const t = p?.tamanhos.find((x) => x.nome === tamanho);
  if (!p || !t) throw new ErroValidacao('Produto ou tamanho não encontrado.');
  t.estoque = estoque;
  await gravar(todos);
  return p;
}

/** Categorias com peças na loja, na ordem sugerida primeiro. */
export function categoriasDe(lista: Produto[]) {
  const usadas = [...new Set(lista.map((p) => p.categoria))];
  const ordem = (c: string) => {
    const i = CATEGORIAS_SUGERIDAS.indexOf(c);
    return i === -1 ? 99 : i;
  };
  return usadas.sort((a, b) => ordem(a) - ordem(b) || a.localeCompare(b));
}

/** Seções (com letra) e códigos de catálogo da vitrine pública. */
export async function catalogoPublico() {
  const { montarCodigos, montarSecoes } = await import('../lib/codigos');
  const produtos = await produtosPublicos();
  const secoes = montarSecoes(categoriasDe(produtos), produtos);
  const codigos = montarCodigos(secoes, produtos);
  return { produtos, secoes, codigos, codigo: (id: string) => codigos.get(id) ?? '' };
}
