/**
 * Busca vetorial da loja (roda no navegador, sem serviço externo).
 *
 * Cada peça e cada consulta viram um vetor esparso de características:
 *   - palavras (com radical: "calças" → "calc"),
 *   - conceitos ("pantalona", "wide leg", "mom" → conceito calça; "festa" → vestido, conjunto),
 *   - trigramas de letras (aguentam erro de digitação).
 * A relevância é a similaridade de cosseno entre os vetores (TF‑IDF), com peso maior para
 * o nome, depois a categoria e as cores. Erros de digitação ("calsa") e palavras pela metade
 * ("cal") são corrigidos contra o vocabulário do catálogo.
 */

export interface DocBusca {
  id: string;
  nome: string;
  categoria: string;
  descricao: string;
  cores: string;
  codigo: string;
}

const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const PARADAS = new Set(
  'de da do das dos para pra com sem e ou a o as os um uma uns umas em no na nos nas que tem ter quero queria preciso procuro procurando algo coisa tipo ver mostra mostrar me por ao aos'.split(' '),
);

/** Radical simples: tira plural e vogal final de gênero ("preta/preto/pretas" → "pret"). */
export function radical(p: string): string {
  let r = semAcento(p).replace(/[^a-z0-9]/g, '');
  if (r.length > 4 && r.endsWith('es')) r = r.slice(0, -2);
  else if (r.length > 3 && r.endsWith('s')) r = r.slice(0, -1);
  if (r.length > 3 && /[aoe]$/.test(r)) r = r.slice(0, -1);
  // diminutivo ("blusinha", "saiinha") e verbo no infinitivo ("trabalhar")
  if (r.length > 5) r = r.replace(/z?inh$/, '');
  if (r.length > 6 && r.endsWith('ar')) r = r.slice(0, -2);
  return r;
}

function palavras(texto: string): string[] {
  return semAcento(texto)
    .split(/[^a-z0-9]+/)
    .filter((p) => p && !PARADAS.has(p));
}

/** Conceitos: vários jeitos de falar a mesma coisa. */
const CONCEITOS: Record<string, string> = {
  calca: 'calca calcas pantalona pantalonas pantacourt legging leggings flare skinny cargo jogger wide mom reta pants pantalon boca-de-sino',
  short: 'short shorts bermuda bermudas',
  vestido: 'vestido vestidos midi longo curtinho tubinho chemise',
  saia: 'saia saias minissaia plissada plissado',
  blusa: 'blusa blusas camiseta camisetas camisa camisas regata cropped top tops body bata cacharrel tshirt ombro',
  conjunto: 'conjunto conjuntos coordenado set',
  jeans: 'jeans jean denim',
  casaco: 'casaco casacos jaqueta jaquetas colete coletes blazer cardigan moletom',
  acessorio: 'acessorio acessorios bolsa bolsas cinto cintos brinco brincos colar colares oculos bone',
  preto: 'preto preta pretos pretas black pretinho',
  branco: 'branco branca brancos brancas offwhite off-white cru white',
  vermelho: 'vermelho vermelha vermelhos vermelhas red',
  azul: 'azul azuis blue',
  rosa: 'rosa rose rosado rose pink',
  bege: 'bege areia nude creme',
  verde: 'verde verdes green',
};

/** Relações mais soltas, só para a consulta: "festa" também puxa vestidos e conjuntos. */
const RELACOES: Record<string, [string, number][]> = {
  calca: [['jeans', 0.25]],
  jeans: [['calca', 0.25]],
  festa: [['vestido', 0.6], ['conjunto', 0.4], ['blusa', 0.15]],
  balada: [['vestido', 0.5], ['conjunto', 0.4], ['blusa', 0.3]],
  trabalho: [['calca', 0.5], ['blusa', 0.35], ['saia', 0.3]],
  praia: [['short', 0.5], ['vestido', 0.4], ['saia', 0.2]],
  verao: [['vestido', 0.4], ['short', 0.4], ['saia', 0.3], ['blusa', 0.2]],
  frio: [['casaco', 0.7], ['calca', 0.3]],
  inverno: [['casaco', 0.7], ['calca', 0.3]],
  casual: [['calca', 0.3], ['jeans', 0.3], ['blusa', 0.3]],
  elegante: [['vestido', 0.4], ['conjunto', 0.3], ['saia', 0.3]],
  presente: [['acessorio', 0.4], ['blusa', 0.2]],
};

// as relações também são procuradas pelo radical
const RELACOES_R: Record<string, [string, number][]> = Object.fromEntries(Object.entries(RELACOES).map(([k, v]) => [radical(k), v]));

// radical → conceitos a que pertence
const PORPALAVRA = new Map<string, string[]>();
for (const [conceito, lista] of Object.entries(CONCEITOS)) {
  for (const p of lista.split(' ')) {
    const r = radical(p);
    const atual = PORPALAVRA.get(r) ?? [];
    if (!atual.includes(conceito)) atual.push(conceito);
    PORPALAVRA.set(r, atual);
  }
}

const trigramas = (p: string): string[] => {
  const s = `^${p}$`;
  const out: string[] = [];
  for (let i = 0; i < s.length - 2; i++) out.push(s.slice(i, i + 3));
  return out;
};

/** Distância de edição com troca de letras vizinhas (Damerau). */
function distancia(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const custo = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + custo);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

type Vetor = Map<string, number>;
const somar = (v: Vetor, k: string, w: number) => v.set(k, (v.get(k) ?? 0) + w);

/** Características de um texto: radicais, conceitos e trigramas. */
function caracteristicas(texto: string, peso: number, v: Vetor) {
  for (const p of palavras(texto)) {
    const r = radical(p);
    if (!r) continue;
    somar(v, `w:${r}`, peso);
    for (const c of PORPALAVRA.get(r) ?? []) somar(v, `c:${c}`, peso * 0.9);
    if (r.length >= 4) for (const t of trigramas(r)) somar(v, `t:${t}`, peso * 0.12);
  }
}

export function criarIndice(docs: DocBusca[]) {
  const vetores = new Map<string, Vetor>();
  const df = new Map<string, number>();
  const vocab = new Set<string>();
  const codigos = new Map<string, string>();

  for (const d of docs) {
    const v: Vetor = new Map();
    caracteristicas(d.nome, 3, v);
    caracteristicas(d.categoria, 2, v);
    caracteristicas(d.cores, 1.5, v);
    caracteristicas(d.descricao, 0.7, v);
    vetores.set(d.id, v);
    for (const k of v.keys()) {
      df.set(k, (df.get(k) ?? 0) + 1);
      if (k.startsWith('w:')) vocab.add(k.slice(2));
    }
    codigos.set(d.id, semAcento(d.codigo).replace(/[^a-z0-9]/g, ''));
  }
  for (const r of PORPALAVRA.keys()) vocab.add(r);

  const N = docs.length;
  const idf = (k: string) => Math.log(1 + (N + 1) / ((df.get(k) ?? 0) + 0.5));
  const norma = (v: Vetor) => {
    let s = 0;
    for (const [k, w] of v) s += (w * idf(k)) ** 2;
    return Math.sqrt(s) || 1;
  };
  const normas = new Map([...vetores].map(([id, v]) => [id, norma(v)]));
  const vocabLista = [...vocab];

  /** Vetor da consulta, já com correção de digitação, palavra pela metade e conceitos. */
  function vetorConsulta(consulta: string): Vetor {
    const q: Vetor = new Map();
    const ps = palavras(consulta);
    ps.forEach((p, i) => {
      let r = radical(p);
      if (!r) return;
      const ultima = i === ps.length - 1;
      const conhecida = vocab.has(r);
      const candidatas: [string, number][] = [];
      if (conhecida) candidatas.push([r, 1]);
      else {
        const max = r.length >= 8 ? 2 : r.length >= 3 ? 1 : 0;
        if (max) {
          let melhor = max + 1;
          for (const w of vocabLista) {
            if (r.length < 4 && w[0] !== r[0]) continue; // palavras curtas: mesma letra inicial
            const dist = distancia(r, w, max);
            if (dist < melhor) melhor = dist;
          }
          if (melhor <= max)
            for (const w of vocabLista) {
              if (r.length < 4 && w[0] !== r[0]) continue;
              if (distancia(r, w, max) === melhor) candidatas.push([w, 0.85 - 0.1 * melhor]);
            }
        }
        // palavra pela metade ("cal", "vest"): vale para o último termo digitado
        if (ultima && r.length >= 2) for (const w of vocabLista) if (w.startsWith(r) && w !== r) candidatas.push([w, 0.75]);
      }
      if (!candidatas.length) candidatas.push([r, 1]); // desconhecida: fica só nos trigramas
      for (const [w, peso] of candidatas) {
        somar(q, `w:${w}`, peso);
        for (const c of PORPALAVRA.get(w) ?? []) somar(q, `c:${c}`, peso * 0.9);
        if (w.length >= 4) for (const t of trigramas(w)) somar(q, `t:${t}`, peso * 0.12);
        for (const [rel, pesoRel] of RELACOES_R[w] ?? []) somar(q, `c:${rel}`, peso * pesoRel);
      }
      // relações pelo conceito ("calça" → jeans) e pela palavra ("festa")
      for (const c of PORPALAVRA.get(r) ?? []) for (const [rel, pesoRel] of RELACOES[c] ?? []) somar(q, `c:${rel}`, pesoRel);
    });
    return q;
  }

  /** Relevância de cada peça (0 a 1). `null` = consulta vazia, mostra tudo. */
  function buscar(consulta: string): Map<string, number> | null {
    const bruto = consulta.trim();
    if (!bruto) return null;
    const resultado = new Map<string, number>();

    // Código exato ou começo dele ("j-01", "j01", "j0")
    const cod = semAcento(bruto).replace(/[^a-z0-9]/g, '');
    if (/^[a-z]\d*$/.test(cod) && cod.length >= 2) {
      for (const [id, c] of codigos) if (c.startsWith(cod)) resultado.set(id, c === cod ? 1 : 0.9);
      if (resultado.size) return resultado;
    }

    const q = vetorConsulta(bruto);
    if (!q.size) return resultado;
    const nq = norma(q);
    const pontos: [string, number][] = [];
    for (const [id, v] of vetores) {
      let dot = 0;
      let achado = 0;
      let total = 0;
      for (const [k, w] of q) {
        const dw = v.get(k);
        const pq = w * idf(k);
        total += pq;
        if (dw) {
          dot += pq * dw * idf(k);
          achado += pq * Math.min(dw / 1.5, 1);
        }
      }
      // cosseno (quão parecido) + cobertura (quanto do pedido a peça atende): peças com
      // descrição longa não perdem para as curtas só pelo tamanho do texto
      const cosseno = dot / (nq * (normas.get(id) ?? 1));
      pontos.push([id, 0.45 * cosseno + 0.55 * (total ? achado / total : 0)]);
    }
    const topo = Math.max(...pontos.map((p) => p[1]));
    // corte: nada abaixo de um piso, nem muito atrás do melhor resultado
    const corte = Math.max(0.12, topo * 0.4);
    for (const [id, s] of pontos) if (s >= corte) resultado.set(id, s);
    return resultado;
  }

  return { buscar };
}
