/** Utilidades do painel (navegador). */
export async function api<T = any>(metodo: string, url: string, corpo?: unknown): Promise<T> {
  const r = await fetch(url, {
    method: metodo,
    headers: corpo instanceof FormData || corpo === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: corpo === undefined ? undefined : corpo instanceof FormData ? corpo : JSON.stringify(corpo),
  });
  if (r.status === 401 && !url.endsWith('/login')) {
    location.href = '/admin/login';
    throw new Error('Sessão expirada');
  }
  const dados = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(dados.erro ?? 'Erro inesperado');
  return dados as T;
}

let tempo: number | undefined;
export function aviso(texto: string, tipo: 'ok' | 'erro' = 'ok') {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = texto;
  el.className = `toast ${tipo} mostrar`;
  clearTimeout(tempo);
  tempo = window.setTimeout(() => el.classList.remove('mostrar'), tipo === 'erro' ? 5000 : 2600);
}

/** Reduz a foto no navegador (máx. 1400px, JPEG) antes de enviar: upload rápido e sem estourar limites. */
export async function reduzirFoto(arquivo: File, lado = 1400, qualidade = 0.86): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(arquivo.type)) throw new Error('Use fotos JPG, PNG ou WebP.');
  const bmp = await createImageBitmap(arquivo);
  const fator = Math.min(1, lado / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * fator);
  c.height = Math.round(bmp.height * fator);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  const blob: Blob = await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Falha ao ler a foto'))), 'image/jpeg', qualidade));
  return new File([blob], 'foto.jpg', { type: 'image/jpeg' });
}
