import type { APIRoute } from 'astro';
import { ABAS, lerAba, lerPeriodo, montarRelatorio, paraCSV, tabela } from '../../../server/relatorios';

export const prerender = false;

/** Baixa uma aba da planilha em CSV (abre no Excel e no Google Planilhas). Protegido pelo middleware do /api/admin. */
export const GET: APIRoute = async ({ url }) => {
  const aba = lerAba(url.searchParams.get('aba'));
  const dias = lerPeriodo(url.searchParams.get('dias'));
  const r = await montarRelatorio(dias);
  const { colunas, linhas } = tabela(r, aba);
  const nome = ABAS.find((a) => a.id === aba)!.nome.toLowerCase().replace(/\s+/g, '-');
  const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  return new Response(paraCSV(colunas, linhas), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="gamu-${nome}-${dias}d-${hoje}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
};
