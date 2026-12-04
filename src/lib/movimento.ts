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
 *  - cortina: voltar ao início cobre a tela, rola e descobre (transição de página)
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
  '.botao, .botao-menu, .botao-seta, .item-barra, [data-abrir-busca], .filtro, [data-mov-press], .miniatura, .btn, .admin-link';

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
const PREENCHE = '.botao, .botao-menu, [data-abrir-busca], .btn';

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

/* ---------- Cortina: voltar ao início ---------- */
let cortina: HTMLElement | null = null;
let ocupado = false;
function criarCortina() {
  if (cortina) return cortina;
  cortina = document.createElement('div');
  cortina.className = 'cortina';
  cortina.setAttribute('aria-hidden', 'true');
  cortina.innerHTML = '<span class="cortina-marca"><b>GAMU</b> <i>MODAS</i></span>';
  document.body.append(cortina);
  return cortina;
}
export function voltarAoInicio() {
  if (ocupado) return;
  if (calmo() || window.scrollY < 40) {
    window.scrollTo({ top: 0, behavior: calmo() ? 'auto' : 'smooth' });
    return;
  }
  ocupado = true;
  const c = criarCortina();
  const marca = c.querySelector('.cortina-marca')!;
  c.style.display = 'flex';
  gsap
    .timeline({
      onComplete: () => {
        c.style.display = 'none';
        ocupado = false;
      },
    })
    .fromTo(c, { yPercent: 100 }, { yPercent: 0, duration: 0.55, ease: 'power4.inOut' })
    .fromTo(marca, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.4, ease: mov.saida }, '-=0.25')
    .add(() => window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }))
    .to(marca, { yPercent: -40, opacity: 0, duration: 0.3, ease: mov.entrada }, '+=0.12')
    .to(c, { yPercent: -100, duration: 0.6, ease: 'power4.inOut' }, '-=0.1');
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
  document.querySelectorAll<HTMLElement>(PREENCHE).forEach(prepararPreenchimento);
  document.querySelectorAll<HTMLElement>('[data-abrir-busca], .botao-menu').forEach((b) => magnetico(b, 0.25));
  if (mouse.matches) document.querySelectorAll<HTMLElement>('[data-roll]').forEach(dividirLink);
  iniciarPressao();
  iniciarRodape();
  iniciarWhatsapp();
  // Logo na página inicial: volta ao hero com a cortina
  document.querySelectorAll<HTMLAnchorElement>('a[href="/"]').forEach((a) =>
    a.addEventListener('click', (e) => {
      if (location.pathname === '/' && !location.search) {
        e.preventDefault();
        voltarAoInicio();
      }
    }),
  );
}
