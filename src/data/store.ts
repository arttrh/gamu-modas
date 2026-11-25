/**
 * DADOS DA LOJA — edite aqui sem mexer em componentes.
 */
export const loja = {
  nome: 'GAMU Modas',
  slogan: 'Jeans é sempre uma boa ideia',
  descricao:
    'Jeans e moda feminina com curadoria da GAMU Modas. Escolha suas peças, monte sua sacola e finalize pelo WhatsApp.',

  /** Só números: DDI (55) + DDD + número. Ex.: 5511987654321 */
  whatsapp: '5511987654321',
  instagram: 'gamu.modas',

  endereco: 'Rua Exemplo, 123 · Sua Cidade',
  horario: 'Seg a Sáb · 9h às 19h',

  /** Texto mostrado na sacola enquanto o frete não é calculado no site */
  avisoFretePagamento: 'Frete e pagamento (Pix ou cartão) são combinados direto com a gente no WhatsApp.',
};

export const linkInstagram = `https://instagram.com/${loja.instagram}`;

export function linkWhatsapp(mensagem?: string) {
  const base = `https://wa.me/${loja.whatsapp}`;
  return mensagem ? `${base}?text=${encodeURIComponent(mensagem)}` : base;
}
