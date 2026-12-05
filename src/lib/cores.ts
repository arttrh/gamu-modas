/** Cores da loja: lista pronta, comparação perceptual (CIELAB) e nome mais parecido. Usado no painel e na validação do servidor. */

export const CORES_PRONTAS: [string, string][] = [
  ['Preto', '#1b1b1b'], ['Branco', '#f7f5f2'], ['Off white', '#ece6da'], ['Bege', '#d8c3a5'], ['Marrom', '#6b4a35'],
  ['Cinza', '#8c8c8c'], ['Rosé', '#d9a99a'], ['Rosa', '#e88fb0'], ['Pink', '#d6246e'], ['Vermelho', '#c1272d'],
  ['Vinho', '#6d1f2f'], ['Laranja', '#e8803a'], ['Amarelo', '#f0c93b'], ['Verde', '#3f8a52'], ['Verde militar', '#5a6240'],
  ['Azul', '#3c6fb4'], ['Azul marinho', '#1f2f55'], ['Azul claro', '#9cc3e6'], ['Jeans claro', '#9db7d3'], ['Jeans escuro', '#31486b'],
  ['Lilás', '#b9a2d6'], ['Roxo', '#6b3f8f'], ['Dourado', '#c9a24a'], ['Prata', '#bfc3c7'],
];
/** "Estampado" não tem um tom único: fica fora da conferência nome × tom. */
export const NOMES_LIVRES = ['estampado', 'multicolor', 'colorido', 'listrado', 'xadrez', 'floral'];

const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

const lin = (v: number) => {
  v /= 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

export function hexParaLab(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const r = lin((n >> 16) & 255), g = lin((n >> 8) & 255), b = lin(n & 255);
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

/** Distância entre dois tons como o olho enxerga (ΔE76): <10 quase igual, 10–25 mesma família, >45 outra cor. */
export function distancia(a: string, b: string): number {
  const [l1, a1, b1] = hexParaLab(a);
  const [l2, a2, b2] = hexParaLab(b);
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

export function nomeMaisProximo(hex: string): { nome: string; distancia: number } {
  let melhor = { nome: CORES_PRONTAS[0][0], distancia: Infinity };
  for (const [nome, h] of CORES_PRONTAS) {
    const d = distancia(hex, h);
    if (d < melhor.distancia) melhor = { nome, distancia: d };
  }
  return melhor;
}

/** Se o nome é de uma cor da lista, o tom precisa ser da mesma família. Devolve o motivo do erro ou null. */
export const LIMITE_NOME_TOM = 45;
export function conferirNomeTom(nome: string, hex: string): string | null {
  const chave = semAcento(nome);
  if (!chave || NOMES_LIVRES.includes(chave)) return null;
  const pronta = CORES_PRONTAS.find(([n]) => semAcento(n) === chave);
  if (!pronta) return null;
  if (distancia(hex, pronta[1]) <= LIMITE_NOME_TOM) return null;
  return `A cor "${nome}" não combina com o tom escolhido (parece ${nomeMaisProximo(hex).nome}). Ajuste o tom ou o nome.`;
}
