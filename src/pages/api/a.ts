import type { APIRoute } from 'astro';
import {
  aparelhoDe, caminhoValido, ehRobo, navegadorDe, origemDe, registrar, registrarCamadas, registrarCliques, registrarElementos, sistemaDe, visitanteDe,
} from '../../server/analitica';
import { dentroDoLimite, ipDe } from '../../server/seguranca';

export const prerender = false;

const vazio = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
const dec = (v: string | null) => {
  if (!v) return undefined;
  try {
    return decodeURIComponent(v).slice(0, 60);
  } catch {
    return undefined;
  }
};

/** Recebe as visitas do site (sendBeacon). Responde sempre 204: quem mede não precisa saber de erros. */
export const POST: APIRoute = async ({ request, locals, clientAddress, url }) => {
  try {
    if (locals.admin) return vazio(); // as visitas da própria loja (quando logada no painel) não contam
    const ua = request.headers.get('user-agent') ?? '';
    if (ehRobo(ua)) return vazio();
    const ip = ipDe(request, clientAddress);
    if (!(await dentroDoLimite('an', ip, 90, 60))) return vazio();
    const texto = await request.text();
    if (texto.length > 3000) return vazio();
    const b = JSON.parse(texto);
    const p = caminhoValido(b?.p);
    if (!p) return vazio();
    const largura = Math.max(0, Math.min(10000, Number(b.w) || 0));
    const base = {
      t: Date.now(),
      v: visitanteDe(ip, ua),
      p,
    };
    if (b.k === 'v') {
      const utm = typeof b.u === 'string' && /^[a-z0-9_.-]{1,30}$/i.test(b.u) ? b.u : undefined;
      await registrar({
        ...base,
        k: 'v',
        o: origemDe(String(b.r ?? '').slice(0, 300), url.hostname, utm),
        d: aparelhoDe(ua, largura),
        n: navegadorDe(ua),
        s: sistemaDe(ua),
        c: dec(request.headers.get('x-vercel-ip-country'))?.slice(0, 2).toUpperCase(),
        r: dec(request.headers.get('x-vercel-ip-country-region')),
        ci: dec(request.headers.get('x-vercel-ip-city')),
      });
    } else if (b.k === 'e') {
      if (b.e === 'sacola') await registrar({ ...base, k: 'e', e: 'sacola' });
    } else if (b.k === 'f') {
      const sc = Math.max(0, Math.min(100, Math.round(Number(b.sc) || 0)));
      const tm = Math.max(0, Math.min(3600, Math.round(Number(b.tm) || 0)));
      await registrar({ ...base, k: 'f', sc, tm });
      const classe = largura < 700 ? 'm' : 'd';
      if (Array.isArray(b.cc) && b.cc.length) await registrarCamadas(b.cc, classe);
      if (Array.isArray(b.el) && b.el.length) await registrarElementos(b.el, classe);
      if (Array.isArray(b.cl) && b.cl.length)
        await registrarCliques(p, b.cl.map((c: any) => [Number(c?.[0]), Number(c?.[1])]), largura < 700 ? 'm' : 'd', Number(b.h) || 0);
    }
  } catch {
    /* medir nunca pode atrapalhar a loja */
  }
  return vazio();
};
