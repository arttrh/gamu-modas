/**
 * Valores PADRÃO da loja. Quem altera no dia a dia é o painel /admin → Configurações
 * (o que for salvo lá vale mais do que este arquivo).
 */
import type { ConfigLoja } from '../server/tipos';

export const lojaFixa = {
  nome: 'GAMU Modas',
  slogan: 'Jeans é sempre uma boa ideia',
  descricao:
    'Jeans e moda feminina com curadoria da GAMU Modas. Escolha suas peças, monte sua sacola e finalize pelo WhatsApp.',
  /** Texto mostrado na sacola enquanto o frete não é calculado no site */
  avisoFretePagamento: 'Frete e pagamento (Pix ou cartão) são combinados direto com a gente no WhatsApp.',
};

/** Endereço de exemplo antigo: enquanto for este, o site não mostra mapa nem rota. */
export const ENDERECO_EXEMPLO = 'Rua Exemplo, 123 · Sua Cidade';

export const configPadrao: ConfigLoja = {
  /** Só números: DDI (55) + DDD + número. Ex.: 5511987654321 */
  whatsapp: '5511987654321',
  instagram: 'gamu.modas',
  endereco: 'Av. do Oratório, 2190',
  horario: 'Seg a Sáb · 9h às 19h',
  faixa: 'Inauguração · pedidos pelo WhatsApp',
};
