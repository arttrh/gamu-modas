/**
 * Aviso de pedido novo por e-mail (Resend). Só liga se existirem as variáveis:
 *   RESEND_API_KEY  — chave criada em resend.com
 *   AVISO_EMAIL     — e-mail que recebe os avisos (o mesmo da conta Resend, no plano grátis de teste)
 *   AVISO_REMETENTE — opcional, ex.: "GAMU <avisos@seudominio.com.br>" (precisa de domínio verificado)
 */
import { env } from './env';
import type { Pedido } from './tipos';

const real = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export async function avisarPedido(p: Pedido): Promise<void> {
  const chave = env('RESEND_API_KEY');
  const para = env('AVISO_EMAIL');
  if (!chave || !para) return;
  const linhas = p.itens
    .map((i: any) => `<li>${esc(String(i.quantidade ?? 1))}× ${esc(String(i.nome ?? 'Peça'))}${i.tamanho ? ` · ${esc(String(i.tamanho))}` : ''}${i.cor ? ` · ${esc(String(i.cor))}` : ''}</li>`)
    .join('');
  const html = `<p><b>Pedido ${esc(p.codigo)}</b>${p.nomeCliente ? ` de ${esc(p.nomeCliente)}` : ''}</p><ul>${linhas}</ul><p>Total: <b>${real(p.total)}</b></p>${p.entrega?.tipo === 'entrega' ? `<p>📍 ${esc(p.entrega.rua)}, ${esc(p.entrega.numero)}${p.entrega.complemento ? ` – ${esc(p.entrega.complemento)}` : ''}<br>${esc(p.entrega.bairro)} · ${esc(p.entrega.cidade)}/${esc(p.entrega.uf)} · CEP ${esc(p.entrega.cep)}</p>` : p.entrega?.tipo === 'retirada' ? '<p>🏬 Retirada na loja</p>' : ''}<p>O cliente vai te chamar no WhatsApp. Veja em /admin/pedidos.</p>`;
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 3500);
  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: ctl.signal,
      headers: { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env('AVISO_REMETENTE') ?? 'GAMU Modas <onboarding@resend.dev>',
        to: [para],
        subject: `Pedido novo ${p.codigo} · ${real(p.total)}`,
        html,
      }),
    });
  } finally {
    clearTimeout(t);
  }
}
