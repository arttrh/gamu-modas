/**
 * Sistema de movimento da GAMU.
 *
 * Tokens: um único easing de saída (expo.out), duração curta para resposta (≤0,45s) e média
 * para entradas (≤0,9s). Só `transform` e `opacity` se animam (leve no iPhone).
 *
 * Padrões:
 *  - preenchimento: botões enchem de tinta a partir do ponto onde o cursor entrou
 *  - magnético: botões pequenos seguem o cursor de leve
 *  - pressão: todo botão afunda (escala) ao toque, no mouse e no celular
 *  - link-roll: o texto do link rola e revela uma cópia por baixo, letra a letra
 *  - logo: cortina rosé com o nome da loja, de qualquer página até o início
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export const mov = {
  saida: 'expo.out',
  entrada: 'power3.in',
  rapido: 0.4,
  medio: 0.7,
};

const calmo = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const mouse = window.matchMedia('(hover: hover) and (pointer: fine)');

/* ---------- Pressão: afunda ao tocar ---------- */
const PRESSAO =
  '.botao, .botao-menu, .botao-seta, .item-barra, [data-abrir-busca], .filtro, [data-mov-press], .miniatura, .btn, .admin-link, .colagem-item, .chip-rod';

function iniciarPressao() {
  let alvo: HTMLElement | null = null;
  document.addEventListener(
    'pointerdown',
    (e) => {
      const el = (e.target as Element).closest<HTMLElement>(PRESSAO);
      if (!el || (el as HTMLButtonElement).disabled || calmo()) return;
      alvo = el;
      gsap.to(el, { scale: 0.95, duration: 0.14, ease: 'power2.out', overwrite: 'auto' });
    },
    { passive: true },
  );
  const soltar = () => {
    if (!alvo) return;
    gsap.to(alvo, { scale: 1, duration: 0.55, ease: 'elastic.out(1, 0.5)', overwrite: 'auto', clearProps: 'scale' });
    alvo = null;
  };
  document.addEventListener('pointerup', soltar, { passive: true });
  document.addEventListener('pointercancel', soltar, { passive: true });
}

/* ---------- Preenchimento a partir do cursor ---------- */
const PREENCHE = '.botao, .botao-menu, [data-abrir-busca], .btn, .chip-rod';

function prepararPreenchimento(el: HTMLElement) {
  if (el.dataset.movPronto) return;
  el.dataset.movPronto = '1';
  const escuro = el.classList.contains('botao-escuro') || el.classList.contains('btn-escuro');
  el.dataset.mov = escuro ? 'escuro' : 'claro';
  const cx = getComputedStyle(el);
  if (cx.position === 'static') el.style.position = 'relative';
  const caixa = document.createElement('span');
  caixa.className = 'mov-caixa';
  caixa.setAttribute('aria-hidden', 'true');
  const disco = document.createElement('span');
  disco.className = 'mov-disco';
  caixa.append(disco);
  el.prepend(caixa);

  const mover = (e: PointerEvent) => {
    const r = el.getBoundingClientRect();
    const d = Math.hypot(r.width, r.height) * 2;
    gsap.set(disco, { width: d, height: d, x: e.clientX - r.left - d / 2, y: e.clientY - r.top - d / 2 });
  };
  el.addEventListener('pointerenter', (e) => {
    if (!mouse.matches || calmo() || (el as HTMLButtonElement).disabled) return;
    mover(e);
    el.classList.add('mov-ligado');
    gsap.fromTo(disco, { scale: 0 }, { scale: 1, duration: 0.6, ease: mov.saida, overwrite: true });
  });
  // Toque (celular): o fundo enche a partir do dedo enquanto está pressionado
  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || calmo() || (el as HTMLButtonElement).disabled) return;
    mover(e);
    el.classList.add('mov-ligado');
    gsap.fromTo(disco, { scale: 0 }, { scale: 1, duration: 0.5, ease: mov.saida, overwrite: true });
  });
  const soltarToque = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' || calmo()) return;
    el.classList.remove('mov-ligado');
    gsap.to(disco, { scale: 0, duration: 0.45, delay: 0.2, ease: mov.saida, overwrite: true });
  };
  el.addEventListener('pointerup', soltarToque);
  el.addEventListener('pointercancel', soltarToque);
  el.addEventListener('pointerleave', (e) => {
    if (!mouse.matches || calmo()) return;
    mover(e);
    el.classList.remove('mov-ligado');
    gsap.to(disco, { scale: 0, duration: 0.45, ease: mov.saida, overwrite: true });
  });
}

/* ---------- Magnético ---------- */
function magnetico(el: HTMLElement, forca = 0.3) {
  if (!mouse.matches || calmo()) return;
  const x = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' });
  const y = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' });
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    x((e.clientX - (r.left + r.width / 2)) * forca);
    y((e.clientY - (r.top + r.height / 2)) * forca);
  });
  el.addEventListener('pointerleave', () => {
    gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.35)', overwrite: 'auto' });
  });
}

/* ---------- Link-roll: letra a letra ---------- */
function dividirLink(el: HTMLElement) {
  if (el.dataset.rollPronto) return;
  el.dataset.rollPronto = '1';
  const nos = [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim());
  nos.forEach((no) => {
    const texto = no.textContent!.replace(/\s+/g, ' ').trim();
    const roll = document.createElement('span');
    roll.className = 'roll';
    roll.setAttribute('aria-hidden', 'true');
    [...texto].forEach((ch, i) => {
      const c = document.createElement('span');
      c.className = 'roll-c';
      c.style.setProperty('--d', `${i * 15}ms`);
      c.textContent = ch === ' ' ? ' ' : ch;
      roll.append(c);
    });
    const leitor = document.createElement('span');
    leitor.className = 'sr-only';
    leitor.textContent = texto;
    no.replaceWith(roll, leitor);
  });
}

/* ---------- Voltar ao topo: só a rolagem suave, sem cortina ---------- */
let ocupado = false;
export function voltarAoInicio() {
  window.scrollTo({ top: 0, behavior: calmo() ? 'auto' : 'smooth' });
}

/* ---------- Embaralhar: letras trocam até se fixar ---------- */
const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const aleatoria = () => LETRAS[Math.floor(Math.random() * LETRAS.length)];

/** Texto simples que se resolve letra a letra (legenda, etiqueta). */
function embaralharTexto(el: HTMLElement, texto: string, dur = 0.6) {
  if (calmo()) {
    el.textContent = texto;
    return;
  }
  const alvo = texto.toUpperCase();
  const p = { v: 0 };
  let ultimo = 0;
  gsap.killTweensOf(p);
  gsap.to(p, {
    v: 1,
    duration: dur,
    ease: 'none',
    onUpdate: () => {
      const agora = performance.now();
      if (agora - ultimo < 35 && p.v < 1) return;
      ultimo = agora;
      const lim = p.v * alvo.length * 1.2;
      el.textContent = [...alvo].map((c, i) => (c === ' ' || i < lim - 2 ? c : aleatoria())).join('');
    },
    onComplete: () => (el.textContent = texto),
  });
}

/** Divide o nome em duas linhas de tamanho parecido. */
function duasLinhas(nome: string): [string, string] {
  const w = nome.toUpperCase().split(/\s+/).filter(Boolean);
  if (w.length < 2) return [w.join(' '), ''];
  let melhor = 1;
  let dif = Infinity;
  for (let i = 1; i < w.length; i++) {
    const d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length);
    if (d < dif) {
      dif = d;
      melhor = i;
    }
  }
  return [w.slice(0, melhor).join(' '), w.slice(melhor).join(' ')];
}

/** Título da transição: cada letra alterna entre grotesca e serifada até se fixar. */
function embaralharTitulo(titulo: HTMLElement, nome: string, dur: number, resolvido = false) {
  const linhas = duasLinhas(nome);
  const els = [titulo.querySelector<HTMLElement>('.t-l1')!, titulo.querySelector<HTMLElement>('.t-l2')!];
  const total = linhas[0].length + linhas[1].length || 1;
  const pintar = (p: number) => {
    const lim = p * total * 1.2;
    let n = 0;
    linhas.forEach((l, li) => {
      els[li].innerHTML = [...l]
        .map((c) => {
          const i = n++;
          if (c === ' ') return '&nbsp;';
          const fixa = p >= 1 || i < lim - 2;
          return fixa ? `<i>${c}</i>` : `<i class="${Math.random() < 0.5 ? 'alt' : ''}">${aleatoria()}</i>`;
        })
        .join('');
    });
  };
  if (resolvido || calmo()) return pintar(1);
  const p = { v: 0 };
  let ultimo = 0;
  gsap.to(p, {
    v: 1,
    duration: dur,
    ease: 'none',
    onUpdate: () => {
      const agora = performance.now();
      if (agora - ultimo < 60 && p.v < 1) return;
      ultimo = agora;
      pintar(p.v);
    },
  });
}

/* ---------- Transição cortina rosé (colagem do rodapé → peça) ---------- */
interface DadosTransicao {
  nome: string;
  foto: string;
  ar?: number;
  marca?: boolean;
}
const partes = () => {
  const t = document.querySelector<HTMLElement>('[data-transicao]');
  if (!t) return null;
  return {
    t,
    cortina: t.querySelector<HTMLElement>('[data-t-cortina]')!,
    foto: t.querySelector<HTMLElement>('[data-t-foto]')!,
    img: t.querySelector<HTMLImageElement>('[data-t-img]')!,
    titulo: t.querySelector<HTMLElement>('[data-t-titulo]')!,
    cont: t.querySelector<HTMLElement>('[data-t-cont]')!,
  };
};

function limparTransicao() {
  document.documentElement.classList.remove('trans-ativa');
  const x = partes();
  if (!x) return;
  x.t.classList.remove('ativa');
  x.titulo.classList.remove('marca');
  x.foto.hidden = false;
  gsap.set([x.cortina, x.foto, x.titulo, x.cont], { clearProps: 'all' });
}

/** Segunda metade: o miolo sobe e some, a cortina desce e revela a página. */
function abrirCortina(x: NonNullable<ReturnType<typeof partes>>, fim: () => void) {
  gsap
    .timeline({ onComplete: fim })
    .to([x.foto, x.titulo, x.cont], { y: -28, opacity: 0, duration: 0.35, ease: 'power2.in' }, 0)
    .to(x.cortina, { y: '150vh', duration: 0.95, ease: 'power4.inOut' }, 0.12);
}

/** Clique na logo: cortina rosé com o nome da loja. Na primeira tela do início só sobe ao topo (sem cortina). */
function irPelaLogo() {
  const x = partes();
  const noInicio = location.pathname === '/' && !location.search;
  if (!x) return location.assign('/');
  if (ocupado) return;
  ocupado = true;
  if (!noInicio) fetch('/', { credentials: 'same-origin', priority: 'low' } as RequestInit).catch(() => {});
  x.foto.hidden = true;
  x.titulo.classList.add('marca');
  x.t.classList.add('ativa');
  gsap.set(x.cortina, { y: '130vh' });
  gsap.set([x.titulo, x.cont], { opacity: 0 });
  const cont = { v: 0 };
  x.cont.textContent = '000';
  gsap
    .timeline({
      onComplete: () => {
        if (noInicio) {
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
          abrirCortina(x, () => {
            limparTransicao();
            ocupado = false;
          });
          return;
        }
        try {
          sessionStorage.setItem('gamu-trans', JSON.stringify({ nome: 'GAMU MODAS', foto: '', marca: true } satisfies DadosTransicao));
        } catch {}
        location.assign('/');
      },
    })
    .to(x.cortina, { y: 0, duration: 0.65, ease: 'power3.inOut' }, 0)
    .add(() => embaralharTitulo(x.titulo, 'GAMU MODAS', 0.7), 0.4)
    .fromTo(x.titulo, { y: 32, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, ease: mov.saida, immediateRender: false }, 0.4)
    .set(x.cont, { opacity: 1 }, 0.4)
    .to(cont, { v: 100, duration: 0.75, ease: 'power1.inOut', onUpdate: () => (x.cont.textContent = String(Math.round(cont.v)).padStart(3, '0')) }, 0.4)
    .to({}, { duration: 0.2 });
}

async function sairParaPeca(a: HTMLAnchorElement) {
  const x = partes();
  const caixa = a.querySelector<HTMLElement>('.colagem-foto');
  if (!x || !caixa) return (location.href = a.href);
  const tr = caixa.getBoundingClientRect();
  const nome = a.dataset.nome ?? '';
  const foto = a.dataset.foto ?? '';
  const ar = tr.width / tr.height;
  // aquece a próxima página enquanto a animação roda
  const pre = document.createElement('link');
  pre.rel = 'prefetch';
  pre.href = a.href;
  document.head.append(pre);
  fetch(a.href, { credentials: 'same-origin', priority: 'low' } as RequestInit).catch(() => {});
  // a foto mantém o formato da colagem (mesma proporção) e só se move com transform
  x.foto.style.setProperty('--ar', String(ar));
  x.img.src = foto;
  try {
    if (foto) await x.img.decode();
  } catch {}
  x.t.classList.add('ativa');
  const r = x.foto.getBoundingClientRect();
  gsap.set(x.cortina, { y: '130vh' });
  gsap.set([x.titulo, x.cont], { opacity: 0 });
  gsap.set(x.foto, { transformOrigin: '0 0', x: tr.left - r.left, y: tr.top - r.top, scale: tr.width / r.width });
  const cont = { v: 0 };
  x.cont.textContent = '000';
  gsap
    .timeline({
      onComplete: () => {
        try {
          sessionStorage.setItem('gamu-trans', JSON.stringify({ nome, foto, ar } satisfies DadosTransicao));
        } catch {}
        location.href = a.href;
      },
    })
    .to(x.cortina, { y: 0, duration: 0.8, ease: 'power3.inOut' }, 0)
    .to(x.foto, { x: 0, y: 0, scale: 1, duration: 0.8, ease: 'power3.inOut' }, 0)
    .set([x.titulo, x.cont], { opacity: 1 }, 0.78)
    .add(() => embaralharTitulo(x.titulo, nome, 0.8), 0.78)
    .to(cont, { v: 100, duration: 0.9, ease: 'power1.inOut', onUpdate: () => (x.cont.textContent = String(Math.round(cont.v)).padStart(3, '0')) }, 0.78)
    .to({}, { duration: 0.1 });
}

/** Na página de destino: já chega coberta e abre a cortina para baixo. */
function chegadaTransicao() {
  const raiz = document.documentElement;
  let dados: DadosTransicao | null = null;
  try {
    dados = JSON.parse(sessionStorage.getItem('gamu-trans') || 'null');
    sessionStorage.removeItem('gamu-trans');
  } catch {}
  const x = partes();
  if (!x || !dados) {
    raiz.classList.remove('trans-ativa');
    return;
  }
  x.titulo.classList.toggle('marca', !!dados.marca);
  x.foto.hidden = !!dados.marca && !dados.foto;
  x.foto.style.setProperty('--ar', String(dados.ar ?? 0.75));
  x.img.src = dados.foto;
  x.cont.textContent = '100';
  embaralharTitulo(x.titulo, dados.nome, 0, true);
  if (calmo()) return limparTransicao();
  const pronto = new Promise<void>((ok) => {
    if (document.readyState === 'complete') ok();
    else window.addEventListener('load', () => ok(), { once: true });
  });
  const espera = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));
  // enquanto abre, a logo não dispara outra cortina por cima
  ocupado = true;
  const fim = () => {
    clearTimeout(rede);
    ocupado = false;
    limparTransicao();
  };
  const rede = setTimeout(fim, 5000); // rede de segurança: nunca deixa a tela coberta
  Promise.race([pronto, espera(1800)])
    .then(() => espera(250))
    .then(() => abrirCortina(x, fim));
}

interface PecaFila {
  slug: string;
  nome: string;
  preco: string;
  foto: string;
}

/** A cada 20 s cada coluna troca de peça: a foto nova sobe e cobre a anterior (colunas defasadas). */
function rodizioColagem(itens: HTMLAnchorElement[]) {
  if (calmo()) return;
  const modeloVazio = document.querySelector<HTMLTemplateElement>('[data-colagem-vazio]');
  const estados = itens.map((a) => {
    let fila: PecaFila[] = [];
    try {
      fila = JSON.parse(a.dataset.fila ?? '[]');
    } catch {}
    return { a, fila, i: 0, ocupado: false };
  });
  const sobre = new Set<HTMLElement>();
  itens.forEach((a) => {
    a.addEventListener('pointerenter', () => sobre.add(a));
    a.addEventListener('pointerleave', () => sobre.delete(a));
  });
  let visivel = false;
  new IntersectionObserver((e) => (visivel = e[0].isIntersecting), { threshold: 0.1 }).observe(itens[0].closest('[data-colagem-caixa]')!);

  function trocar(est: (typeof estados)[number]) {
    const { a, fila } = est;
    if (fila.length < 2 || est.ocupado || sobre.has(a) || a.offsetParent === null) return;
    const prox = fila[(est.i + 1) % fila.length];
    const caixa = a.querySelector<HTMLElement>('.colagem-foto')!;
    const slide = document.createElement('span');
    slide.className = 'colagem-slide';
    if (prox.foto) {
      const img = new Image();
      img.alt = '';
      img.decoding = 'async';
      img.src = prox.foto;
      slide.append(img);
    } else if (modeloVazio) slide.append(modeloVazio.content.cloneNode(true));
    est.ocupado = true;
    const antigos = [...caixa.children] as HTMLElement[];
    caixa.append(slide);
    gsap.fromTo(
      slide,
      { yPercent: 100 },
      {
        yPercent: 0,
        duration: 0.95,
        ease: 'power4.inOut',
        onComplete: () => {
          antigos.forEach((n) => n.remove());
          slide.style.transform = '';
          est.ocupado = false;
        },
      },
    );
    est.i = (est.i + 1) % fila.length;
    // a peça do link acompanha a foto
    a.href = `/produto/${prox.slug}`;
    a.dataset.nome = prox.nome;
    a.dataset.preco = prox.preco;
    a.dataset.foto = prox.foto;
    const legenda = a.querySelector<HTMLElement>('[data-colagem-legenda]');
    if (legenda) embaralharTexto(legenda, prox.nome, 0.7);
  }

  estados.forEach((est, n) => {
    if (est.fila.length < 2) return;
    // a primeira foto já vem no HTML; as novas só carregam na hora de entrar
    window.setInterval(() => {
      if (visivel && !document.hidden) trocar(est);
    }, 20000 + n * 1800);
  });
}

function iniciarColagem() {
  const itens = [...document.querySelectorAll<HTMLAnchorElement>('[data-colagem]')];
  if (!itens.length) return;
  itens.forEach((a) =>
    a.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || calmo()) return;
      e.preventDefault();
      sairParaPeca(a);
    }),
  );
  rodizioColagem(itens);
  if (!mouse.matches) return;
  const tag = document.querySelector<HTMLElement>('[data-colagem-tag]');
  const tx = tag ? gsap.quickTo(tag, 'x', { duration: 0.35, ease: 'power3.out' }) : null;
  const ty = tag ? gsap.quickTo(tag, 'y', { duration: 0.35, ease: 'power3.out' }) : null;
  itens.forEach((a) => {
    const legenda = a.querySelector<HTMLElement>('[data-colagem-legenda]');
    a.addEventListener('pointerenter', (e) => {
      if (legenda) embaralharTexto(legenda, a.dataset.nome ?? '', 0.55);
      if (tag) {
        gsap.set(tag, { x: e.clientX + 16, y: e.clientY + 16 });
        tag.classList.add('ligada');
        embaralharTexto(tag, `Ver peça · ${a.dataset.preco ?? ''}`, 0.5);
      }
    });
    a.addEventListener('pointermove', (e) => {
      tx?.(e.clientX + 16);
      ty?.(e.clientY + 16);
    });
    a.addEventListener('pointerleave', () => tag?.classList.remove('ligada'));
  });
}

/* ---------- Início ---------- */
function iniciarRodape() {
  const marca = document.querySelector<HTMLElement>('[data-marca-rodape]');
  if (!marca) return;
  const letras = marca.querySelectorAll<HTMLElement>('.fw-letra');
  if (calmo()) return;
  gsap.set(letras, { yPercent: 115 });
  ScrollTrigger.create({
    trigger: marca,
    start: 'top 92%',
    once: true,
    onEnter: () => gsap.to(letras, { yPercent: 0, duration: 1, ease: mov.saida, stagger: 0.07, delay: 0.1 }),
  });
}

function iniciarWhatsapp() {
  const wa = document.querySelector<HTMLElement>('[data-whatsapp-flutuante]');
  const topo = document.querySelector<HTMLElement>('[data-voltar-topo]');
  if (!calmo()) {
    if (wa) gsap.fromTo(wa, { scale: 0, rotate: -40, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 0.9, ease: 'back.out(1.8)', delay: 1.1 });
  } else if (wa) wa.style.opacity = '1';
  if (wa) magnetico(wa, 0.35);
  if (topo) {
    magnetico(topo, 0.3);
    let visivel = false;
    const alternar = () => {
      const mostrar = window.scrollY > window.innerHeight * 1.1;
      if (mostrar === visivel) return;
      visivel = mostrar;
      topo.style.pointerEvents = mostrar ? 'auto' : 'none';
      topo.tabIndex = mostrar ? 0 : -1;
      gsap.to(topo, { autoAlpha: mostrar ? 1 : 0, y: mostrar ? 0 : 16, duration: 0.45, ease: mov.saida, overwrite: 'auto' });
    };
    gsap.set(topo, { autoAlpha: 0, y: 16 });
    window.addEventListener('scroll', alternar, { passive: true });
    topo.addEventListener('click', voltarAoInicio);
  }
}

/** Painel: botões com o mesmo preenchimento/pressão da loja + entrada suave da página. */
export function iniciarAdmin() {
  document.querySelectorAll<HTMLElement>(PREENCHE).forEach(prepararPreenchimento);
  iniciarPressao();
  if (calmo()) return;
  const blocos = [...document.querySelectorAll<HTMLElement>('main > *')].slice(0, 12);
  if (blocos.length)
    gsap.fromTo(
      blocos,
      { opacity: 0, y: 18 },
      { opacity: 1, y: 0, duration: 0.65, ease: mov.saida, stagger: 0.07, clearProps: 'opacity,transform' },
    );
  // a barra do painel só anima na primeira visita da sessão: ao trocar de aba ela fica parada
  const topo = document.querySelector<HTMLElement>('body > header');
  const jaVista = sessionStorage.getItem('gamu-admin-nav-anim');
  sessionStorage.setItem('gamu-admin-nav-anim', '1');
  if (topo && !jaVista) gsap.fromTo(topo.querySelectorAll('nav a'), { opacity: 0, y: -8 }, { opacity: 1, y: 0, duration: 0.5, ease: mov.saida, stagger: 0.04, clearProps: 'opacity,transform' });
}

export function iniciarMovimento() {
  chegadaTransicao();
  iniciarColagem();
  document.querySelectorAll<HTMLElement>(PREENCHE).forEach((el) => {
    // os links do rodapé só viram botões (com preenchimento) no celular
    if (el.classList.contains('chip-rod') && window.innerWidth >= 640) return;
    prepararPreenchimento(el);
  });
  document.querySelectorAll<HTMLElement>('[data-abrir-busca]:not(.celula), .botao-menu').forEach((b) => magnetico(b, 0.25));
  if (mouse.matches) document.querySelectorAll<HTMLElement>('[data-roll]').forEach(dividirLink);
  iniciarPressao();
  iniciarRodape();
  iniciarWhatsapp();
  // voltar pelo botão do navegador não pode reabrir a cortina
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    ocupado = false;
    limparTransicao();
  });
  // Logo: cortina rosé. Outros links para o início, já estando nele: só rolam até o topo
  document.querySelectorAll<HTMLAnchorElement>('a[href="/"]').forEach((a) =>
    a.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      // ainda na primeira tela do início: nada de cortina, só sobe ao topo
      const noTopoDoInicio = location.pathname === '/' && !location.search && window.scrollY < window.innerHeight;
      if (a.hasAttribute('data-logo') && noTopoDoInicio) {
        e.preventDefault();
        voltarAoInicio();
        return;
      }
      if (a.hasAttribute('data-logo') && !calmo()) {
        e.preventDefault();
        irPelaLogo();
        return;
      }
      if (location.pathname === '/' && !location.search) {
        e.preventDefault();
        voltarAoInicio();
      }
    }),
  );
}
