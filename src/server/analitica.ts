/**
 * Analítica própria da loja: sem cookie, sem guardar IP.
 * O "visitante" é um hash de IP + navegador + dia + segredo (muda todo dia e não volta ao IP),
 * por isso não precisa de aviso de cookies. Guardamos só: página, origem, aparelho e região aproximada.
 */
import { createHash } from 'node:crypto';
import { env } from './env';
import { kv } from './kv';

const CH_EVENTOS = 'gamu:an:ev';
const chCliques = (p: string) => `gamu:an:cl:${p}`;
const MAX_EVENTOS = 12000;
const MAX_CLIQUES = 3000;
const CH_ELEMENTOS = 'gamu:an:el';

export interface Evento {
  t: number; // ms
  k: 'v' | 'f' | 'e'; // visita | fim da visita | evento (sacola, pedido)
  e?: 'sacola' | 'pedido';
  v: string; // visitante do dia
  p: string; // caminho
  o?: string; // origem (Instagram, Google…)
  d?: 'm' | 't' | 'd'; // celular, tablet, computador
  n?: string; // navegador
  s?: string; // sistema
  c?: string; // país
  r?: string; // estado
  ci?: string; // cidade
  sc?: number; // rolagem máxima %
  tm?: number; // segundos na página
}

const ROBO = /bot|crawl|spider|slurp|facebookexternalhit|preview|lighthouse|headless|monitor|uptime|curl|wget|python|axios|node-fetch|go-http|vercel|whatsapp\/|telegram|discord|skype|embedly|pingdom|gtmetrix|semrush|ahrefs|mj12|bytespider/i;
export const ehRobo = (ua: string) => !ua || ua.length < 20 || ROBO.test(ua);

export function caminhoValido(p: unknown): string | null {
  if (typeof p !== 'string' || p.length > 120 || !/^\/[A-Za-z0-9\-._~/%]*$/.test(p)) return null;
  let d = p;
  try {
    d = decodeURIComponent(p);
  } catch {
    return null;
  }
  d = d.toLowerCase().replace(/\/{2,}/g, '/').replace(/(.)\/$/, '$1');
  if (d.split('/').some((seg) => seg === 'admin' || seg === 'api')) return null;
  return d;
}

export function origemDe(referrer: string, host: string, utm?: string): string {
  if (utm) {
    const u = utm.toLowerCase();
    if (/insta|^ig$/.test(u)) return 'Instagram';
    if (/whats|^wa$/.test(u)) return 'WhatsApp';
    if (/face|^fb$/.test(u)) return 'Facebook';
    if (/tiktok/.test(u)) return 'TikTok';
    if (/google|adwords/.test(u)) return 'Google';
    return `Campanha: ${u.slice(0, 20)}`;
  }
  if (!referrer) return 'Direto';
  let h = '';
  try {
    h = new URL(referrer).hostname.replace(/^www\./, '');
  } catch {
    return 'Direto';
  }
  if (h === host.replace(/^www\./, '')) return 'Interno';
  if (/instagram\.com$/.test(h) || h === 'l.instagram.com') return 'Instagram';
  if (/(^|\.)whatsapp\.com$|^wa\.me$/.test(h)) return 'WhatsApp';
  if (/(^|\.)(facebook|fb)\.com$|^l\.facebook\.com$/.test(h)) return 'Facebook';
  if (/tiktok\.com$/.test(h)) return 'TikTok';
  if (/pinterest\./.test(h)) return 'Pinterest';
  if (/google\./.test(h)) return 'Google';
  if (/bing\.com$|duckduckgo\.com$|yahoo\./.test(h)) return 'Outras buscas';
  return h.slice(0, 30);
}

export function aparelhoDe(ua: string, largura: number): 'm' | 't' | 'd' {
  if (/ipad|tablet/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua))) return 't';
  if (/mobi|iphone|android/i.test(ua) || (largura > 0 && largura < 700)) return 'm';
  return 'd';
}
export function navegadorDe(ua: string): string {
  if (/instagram/i.test(ua)) return 'App do Instagram';
  if (/fban|fbav/i.test(ua)) return 'App do Facebook';
  if (/edg\//i.test(ua)) return 'Edge';
  if (/opr\/|opera/i.test(ua)) return 'Opera';
  if (/samsungbrowser/i.test(ua)) return 'Samsung Internet';
  if (/chrome|crios/i.test(ua)) return 'Chrome';
  if (/firefox|fxios/i.test(ua)) return 'Firefox';
  if (/safari/i.test(ua)) return 'Safari';
  return 'Outro';
}
export function sistemaDe(ua: string): string {
  if (/iphone|ipad|ipod/i.test(ua)) return 'iOS';
  if (/android/i.test(ua)) return 'Android';
  if (/windows/i.test(ua)) return 'Windows';
  if (/mac os/i.test(ua)) return 'macOS';
  if (/linux/i.test(ua)) return 'Linux';
  return 'Outro';
}

export const visitanteDe = (ip: string, ua: string) => {
  const dia = new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);
  return createHash('sha256').update(`${ip}|${ua}|${dia}|${env('SESSION_SECRET') ?? 'dev'}`).digest('hex').slice(0, 10);
};

export async function registrar(e: Evento): Promise<void> {
  await kv.lpush(CH_EVENTOS, JSON.stringify(e), MAX_EVENTOS);
}

export async function registrarCliques(caminho: string, cliques: [number, number][], classe: 'm' | 'd', alturaDoc: number) {
  const h = Math.max(300, Math.min(30000, Math.round(alturaDoc)));
  for (const [x, y] of cliques.slice(0, 20)) {
    if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 1000 || y < 0 || y > 30000) continue;
    await kv.lpush(chCliques(caminho), `${Math.round(x)},${Math.round(y)},${classe},${h}`, MAX_CLIQUES);
  }
}

/** Cliques dentro de camadas (sacola, menu, busca): posição relativa ao painel, não à página. */
export async function registrarCamadas(cc: unknown[], classe: 'm' | 'd') {
  for (const c of cc.slice(0, 20)) {
    const [x, y, camada, h] = c as [number, number, string, number];
    if (!/^[a-z0-9-]{1,20}$/.test(String(camada))) continue;
    if (!(x >= 0 && x <= 1000 && y >= 0 && y <= 5000)) continue;
    await kv.lpush(chCliques(`@${camada}`), `${Math.round(x)},${Math.round(y)},${classe},${Math.max(300, Math.min(5000, Math.round(Number(h) || 0)))}`, MAX_CLIQUES);
  }
}

export async function registrarElementos(rotulos: unknown[], classe: 'm' | 'd') {
  const t = Date.now();
  for (const r of rotulos.slice(0, 20)) {
    const txt = String(r).replace(/[|\n\r]/g, ' ').trim().slice(0, 50);
    if (txt.length < 2) continue;
    const [camada, ...resto] = String(r).split('|');
    const nome = resto.join(' ').replace(/[\n\r]/g, ' ').trim().slice(0, 40);
    if (!nome || !/^[a-z0-9-]{0,20}$/.test(camada)) continue;
    await kv.lpush(CH_ELEMENTOS, `${t}|${camada}|${classe}|${nome}`, 6000);
  }
}

export async function cliquesDe(caminho: string, classe: 'm' | 'd') {
  const bruto = await kv.lrange(chCliques(caminho), 0, MAX_CLIQUES - 1);
  const pts: { x: number; y: number }[] = [];
  let altura = 0;
  for (const l of bruto) {
    const [x, y, c, h] = l.split(',');
    if (c !== classe) continue;
    pts.push({ x: Number(x), y: Number(y) });
    altura = Math.max(altura, Number(h));
  }
  return { pts, altura };
}

// ───────── leitura / resumo ─────────
const diaBr = (t: number) => new Date(t - 3 * 3600_000).toISOString().slice(0, 10);
const horaBr = (t: number) => new Date(t - 3 * 3600_000).getUTCHours();

const nomesPais = new Intl.DisplayNames(['pt-BR'], { type: 'region' });
export const nomePais = (c?: string) => {
  if (!c) return 'Desconhecido';
  try {
    return nomesPais.of(c) ?? c;
  } catch {
    return c;
  }
};

const top = (m: Map<string, number>, n = 8) =>
  [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([nome, qtd]) => ({ nome, qtd }));
const soma = (m: Map<string, number>, k: string, v = 1) => m.set(k, (m.get(k) ?? 0) + v);

export async function resumo(dias: number) {
  const brutos = await kv.lrange(CH_EVENTOS, 0, MAX_EVENTOS - 1);
  const desde = Date.now() - dias * 86400_000;
  const evs: Evento[] = [];
  for (const b of brutos) {
    try {
      const e = JSON.parse(b) as Evento;
      if (e.t >= desde && caminhoValido(e.p)) evs.push(e);
    } catch {}
  }
  const visitas = evs.filter((e) => e.k === 'v');
  const marcos = evs.filter((e) => e.k === 'e');
  const fins = evs.filter((e) => e.k === 'f');

  const porDia = new Map<string, number>();
  for (let i = dias - 1; i >= 0; i--) porDia.set(diaBr(Date.now() - i * 86400_000), 0);
  const unicos = new Set<string>();
  const paginas = new Map<string, number>(), origens = new Map<string, number>(), paises = new Map<string, number>(),
    lugares = new Map<string, number>(), aparelhos = new Map<string, number>(), navegadores = new Map<string, number>(),
    sistemas = new Map<string, number>(), horas = new Map<string, number>(), produtos = new Map<string, number>();
  const porVisitante = new Map<string, number>();
  const rotulo = { m: 'Celular', t: 'Tablet', d: 'Computador' } as const;

  for (const e of visitas) {
    const dia = diaBr(e.t);
    if (porDia.has(dia)) soma(porDia, dia);
    unicos.add(`${dia}|${e.v}`);
    soma(porVisitante, `${dia}|${e.v}`);
    soma(paginas, e.p);
    if (e.o && e.o !== 'Interno') soma(origens, e.o);
    soma(paises, nomePais(e.c));
    const lugar = [e.ci, e.r].filter(Boolean).join(' · ');
    if (lugar) soma(lugares, `${lugar}${e.c && e.c !== 'BR' ? ` (${e.c})` : ''}`);
    soma(aparelhos, rotulo[e.d ?? 'd']);
    if (e.n) soma(navegadores, e.n);
    if (e.s) soma(sistemas, e.s);
    soma(horas, String(horaBr(e.t)));
    if (e.p.startsWith('/produto/')) soma(produtos, e.p.slice(9));
  }
  const comRolagem = fins.filter((f) => typeof f.sc === 'number');
  const comTempo = fins.filter((f) => typeof f.tm === 'number' && f.tm! > 0 && f.tm! < 1800);
  const media = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0);
  const voltaram = [...porVisitante.values()].filter((n) => n > 1).length;

  const elementos = new Map<string, number>();
  const nomeCamada: Record<string, string> = { sacola: 'Sacola', menu: 'Menu', busca: 'Busca' };
  for (const l of await kv.lrange(CH_ELEMENTOS, 0, 5999)) {
    const [t, camada, , ...n] = l.split('|');
    if (Number(t) < desde) continue;
    soma(elementos, `${nomeCamada[camada] ?? (camada ? 'Janela' : 'Página')} › ${n.join('|')}`);
  }

  const dv = (e: Evento) => `${diaBr(e.t)}|${e.v}`;
  const viram = new Set(visitas.filter((e) => e.p.startsWith('/produto/')).map(dv));
  const sacola = new Set(marcos.filter((e) => e.e === 'sacola').map(dv));
  const pedido = new Set(marcos.filter((e) => e.e === 'pedido').map(dv));
  const funil = [
    { nome: 'Entraram na loja', qtd: unicos.size },
    { nome: 'Abriram uma peça', qtd: viram.size },
    { nome: 'Puseram na sacola', qtd: sacola.size },
    { nome: 'Enviaram o pedido', qtd: pedido.size },
  ];

  return {
    dias,
    funil,
    elementos: top(elementos, 14),
    visitas: visitas.length,
    visitantes: unicos.size,
    paginasPorVisitante: unicos.size ? Math.round((visitas.length / unicos.size) * 10) / 10 : 0,
    rolagemMedia: media(comRolagem.map((f) => f.sc!)),
    tempoMedio: media(comTempo.map((f) => f.tm!)),
    voltaram,
    serie: [...porDia.entries()].map(([dia, qtd]) => ({ dia, qtd })),
    paginas: top(paginas, 10),
    produtos: top(produtos, 8),
    origens: top(origens),
    paises: top(paises, 6),
    lugares: top(lugares, 10),
    aparelhos: top(aparelhos, 3),
    navegadores: top(navegadores, 6),
    sistemas: top(sistemas, 6),
    horas: Array.from({ length: 24 }, (_, h) => ({ hora: h, qtd: horas.get(String(h)) ?? 0 })),
  };
}
