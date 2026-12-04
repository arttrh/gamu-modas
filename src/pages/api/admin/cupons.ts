import type { APIRoute } from 'astro';
import { registrar } from '../../../server/auditoria';
import { ErroPermissao } from '../../../server/catalogo';
import { listarCupons, removerCupom, salvarCupom } from '../../../server/cupons';
import { json, lerJson, tratarErro, negarSeNaoAdmin } from '../../../server/http';
import { COOKIE_PRECOS, precosLiberados } from '../../../server/seguranca';

export const prerender = false;

const negar = () => {
  throw new ErroPermissao('Para mexer em cupons, desbloqueie a edição de preços.', 'precos-bloqueados');
};

export const GET: APIRoute = async ({ locals }) => {
  const negado = negarSeNaoAdmin(locals);
  if (negado) return negado;
  return json({ cupons: await listarCupons() });
};

/** Criar ou editar (com `original` = código antes da edição). Exige a senha de preços. */
export const POST: APIRoute = async ({ request, cookies, locals }) => {
  const negado = negarSeNaoAdmin(locals);
  if (negado) return negado;
  try {
    if (!precosLiberados(cookies.get(COOKIE_PRECOS)?.value)) negar();
    const corpo = await lerJson(request, 4000);
    const { cupom, anterior } = await salvarCupom(corpo, typeof corpo?.original === 'string' ? corpo.original : undefined);
    const mudou = !anterior || anterior.valor !== cupom.valor || anterior.tipo !== cupom.tipo || anterior.minimo !== cupom.minimo || anterior.ativo !== cupom.ativo;
    await registrar(anterior ? 'cupom editado' : 'cupom criado', `${cupom.codigo}: ${cupom.tipo === 'percentual' ? `${cupom.valor}%` : `R$ ${cupom.valor.toFixed(2).replace('.', ',')}`}${mudou ? '' : ' (dados gerais)'}${cupom.ativo ? '' : ' · desligado'}`);
    return json({ ok: true, cupom });
  } catch (e) {
    return tratarErro(e);
  }
};

export const DELETE: APIRoute = async ({ request, cookies, locals }) => {
  const negado = negarSeNaoAdmin(locals);
  if (negado) return negado;
  try {
    if (!precosLiberados(cookies.get(COOKIE_PRECOS)?.value)) negar();
    const { codigo } = await lerJson(request, 300);
    const removido = await removerCupom(String(codigo));
    if (removido) await registrar('cupom excluído', removido.codigo);
    return json({ ok: true });
  } catch (e) {
    return tratarErro(e);
  }
};
