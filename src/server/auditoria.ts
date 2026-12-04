/** Histórico do painel: quem mexeu em preço, produto, cupom e pedido, e quando. Guarda só as últimas 500 entradas. */
import { kv } from './kv';
import type { EntradaAuditoria } from './tipos';

const CHAVE = 'gamu:auditoria';

export async function registrar(acao: string, detalhe: string): Promise<void> {
  try {
    const entrada: EntradaAuditoria = { quando: new Date().toISOString(), acao, detalhe: detalhe.slice(0, 300) };
    await kv.lpush(CHAVE, JSON.stringify(entrada), 500);
  } catch (e) {
    console.error('auditoria: falha ao registrar', e);
  }
}

export async function listarAuditoria(limite = 200): Promise<EntradaAuditoria[]> {
  try {
    return (await kv.lrange(CHAVE, 0, limite - 1)).map((x) => JSON.parse(x) as EntradaAuditoria);
  } catch {
    return [];
  }
}
