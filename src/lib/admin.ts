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
  if (!r.ok) {
    const erro = new Error(dados.erro ?? 'Erro inesperado') as Error & { codigo?: string };
    erro.codigo = dados.codigo;
    throw erro;
  }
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
  const bmp = await createImageBitmap(arquivo).catch(() => {
    throw new Error('Não consegui abrir essa foto. Use uma foto JPG, PNG ou WebP.');
  });
  const fator = Math.min(1, lado / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * fator);
  c.height = Math.round(bmp.height * fator);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  const blob: Blob = await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Falha ao ler a foto'))), 'image/jpeg', qualidade));
  return new File([blob], 'foto.jpg', { type: 'image/jpeg' });
}

/**
 * Senha de preços (navegador). Preço, promoção e cupom só mudam com a liberação ativa (15 min).
 * A checagem de verdade é do servidor; aqui só mostramos o estado e pedimos a senha.
 * Eventos: window "precos" com { liberado } sempre que o estado muda.
 */
export function iniciarPrecos() {
  const barra = document.querySelector<HTMLElement>('[data-precos-barra]');
  const dialogo = document.getElementById('dialogo-precos') as HTMLDialogElement | null;
  if (!barra || !dialogo) return { liberado: () => false, pedir: async () => false };
  const caixa: HTMLElement = barra;
  const caixaDialogo: HTMLDialogElement = dialogo;

  const texto = caixa.querySelector<HTMLElement>('[data-precos-texto]')!;
  const acao = caixa.querySelector<HTMLButtonElement>('[data-precos-acao]')!;
  const form = caixaDialogo.querySelector<HTMLFormElement>('form')!;
  const erro = caixaDialogo.querySelector<HTMLElement>('[data-precos-erro]')!;
  let ate = 0;
  let resolver: ((ok: boolean) => void) | null = null;

  const hora = (ms: number) => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const liberado = () => ate > Date.now();

  function desenhar() {
    const agora = liberado();
    caixa.dataset.estado = agora ? 'liberado' : 'bloqueado';
    texto.textContent = agora ? `Preços liberados até ${hora(ate)}. Feche quando terminar.` : 'Preços bloqueados. Para mudar preço, promoção ou cupom, digite a senha de preços.';
    acao.textContent = agora ? 'Bloquear agora' : 'Desbloquear preços';
    window.dispatchEvent(new CustomEvent('precos', { detail: { liberado: agora } }));
  }

  async function bloquear() {
    await fetch('/api/admin/precos', { method: 'DELETE' });
    ate = 0;
    desenhar();
  }

  function pedir(): Promise<boolean> {
    if (liberado()) return Promise.resolve(true);
    erro.textContent = '';
    form.reset();
    caixaDialogo.showModal();
    return new Promise((res) => (resolver = res));
  }

  acao.addEventListener('click', () => (liberado() ? bloquear() : void pedir()));
  caixaDialogo.querySelector('[data-precos-cancelar]')?.addEventListener('click', () => {
    caixaDialogo.close();
    resolver?.(false);
    resolver = null;
  });
  caixaDialogo.addEventListener('close', () => {
    resolver?.(liberado());
    resolver = null;
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const botao = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
    botao.disabled = true;
    erro.textContent = '';
    try {
      await api('POST', '/api/admin/precos', { senha: new FormData(form).get('senha') });
      ate = Date.now() + 15 * 60 * 1000;
      caixaDialogo.close();
      desenhar();
    } catch (err) {
      erro.textContent = (err as Error).message;
    } finally {
      botao.disabled = false;
    }
  });

  // Estado ao abrir a página (o cookie é invisível para o navegador, então perguntamos)
  fetch('/api/admin/precos')
    .then((r) => r.json())
    .then((d: { liberado: boolean; ate: number }) => {
      ate = d.liberado ? d.ate : 0;
      desenhar();
    })
    .catch(() => desenhar());
  // Quando a liberação vence, a tela volta a bloquear sozinha
  setInterval(() => {
    if (ate && !liberado()) {
      ate = 0;
      desenhar();
    }
  }, 15_000);

  return { liberado, pedir };
}
