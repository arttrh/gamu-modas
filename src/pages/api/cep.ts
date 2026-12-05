import type { APIRoute } from 'astro';
import { json } from '../../server/http';
import { dentroDoLimite, ipDe } from '../../server/seguranca';

export const prerender = false;

/** Busca o endereço pelo CEP (ViaCEP) pelo servidor: o navegador da cliente não fala com terceiros e o CSP continua fechado. */
export const GET: APIRoute = async ({ url, request, clientAddress }) => {
  const cep = (url.searchParams.get('cep') ?? '').replace(/\D/g, '');
  if (cep.length !== 8) return json({ erro: 'CEP inválido.' }, 400);
  if (!(await dentroDoLimite('cep', ipDe(request, clientAddress), 30, 600))) return json({ erro: 'Muitas consultas. Preencha à mão.' }, 429);
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 3500);
  try {
    const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: ctl.signal });
    const d: any = await r.json();
    if (!r.ok || d?.erro) return json({ erro: 'CEP não encontrado. Preencha à mão.' });
    return json({ rua: d.logradouro ?? '', bairro: d.bairro ?? '', cidade: d.localidade ?? '', uf: d.uf ?? '' });
  } catch {
    return json({ erro: 'Não deu para buscar o CEP. Preencha à mão.' }); // 200: não é falha do site, só o serviço de CEP fora do ar
  } finally {
    clearTimeout(t);
  }
};
