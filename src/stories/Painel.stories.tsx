import type { Meta, StoryObj } from '@storybook/react-vite';
import Painel, { type DadosPainel } from '@/components/admin/Painel';

/** Dashboard do /admin (Tremor + Recharts). Dados de demonstração. */
const meta: Meta<typeof Painel> = { title: 'Admin/Painel', component: Painel, parameters: { layout: 'fullscreen' } };
export default meta;

const receitas = [0, 149.9, 0, 339.8, 189.9, 0, 0, 229.9, 499.7, 0, 149.9, 199.9, 0, 379.8];
const pedidosDia = [0, 1, 0, 2, 1, 0, 0, 1, 3, 0, 1, 1, 0, 2];
const dias = receitas.map((receita, i) => ({
  dia: `${String(20 + (i % 11)).padStart(2, '0')}/11`,
  receita,
  pedidos: pedidosDia[i],
  pecas: pedidosDia[i] * 2,
  ticket: pedidosDia[i] ? Math.round((receita / pedidosDia[i]) * 100) / 100 : 0,
  novos: i % 5 === 0 ? 1 : 0,
  cancelados: i === 6 ? 1 : 0,
}));

const demo: DadosPainel = {
  dias: 14,
  kpis: [
    { rotulo: 'Receita', valor: 'R$ 2.139,10', detalhe: 'pedidos confirmados', href: '#', variacao: 18 },
    { rotulo: 'Pedidos confirmados', valor: '12', detalhe: 'de 16 recebido(s)', href: '#', variacao: 9 },
    { rotulo: 'Peças vendidas', valor: '24', detalhe: 'unidades confirmadas', href: '#', variacao: -4 },
    { rotulo: 'Ticket médio', valor: 'R$ 178,26', detalhe: 'por pedido confirmado', href: '#', variacao: null },
    { rotulo: 'Em aberto', valor: '3', detalhe: 'aguardando confirmação', href: '#', tom: 'alerta' },
    { rotulo: 'Esgotados', valor: '0', detalhe: '8 peça(s) à venda', href: '#', tom: 'ok' },
  ],
  porDia: dias,
  porSecao: [
    { nome: 'Jeans', pecas: 10, receita: 1099.0 },
    { nome: 'Conjuntos', pecas: 6, receita: 640.2 },
    { nome: 'Vestidos', pecas: 5, receita: 399.9 },
  ],
  porTamanho: [
    { nome: 'P', pecas: 5, receita: 450 },
    { nome: 'M', pecas: 11, receita: 990 },
    { nome: 'G', pecas: 6, receita: 540 },
    { nome: 'GG', pecas: 2, receita: 159.1 },
  ],
  status: { confirmados: 12, novos: 3, cancelados: 1 },
  maisVendidas: [
    { name: 'J-01 Colete Jeans Decote V', value: 6 },
    { name: 'J-02 Calça Wide Leg Clara', value: 4 },
    { name: 'C-01 Conjunto Vermelho Franzido', value: 3 },
  ],
  estoque: [
    { nome: 'Conjunto Vermelho', unidades: 4, tamanhos: 'P: 1 · M: 2 · G: 1', href: '#' },
    { nome: 'Colete Jeans Decote V', unidades: 9, tamanhos: 'P: 3 · M: 4 · G: 2', href: '#' },
    { nome: 'Calça Wide Leg Clara', unidades: 11, tamanhos: '36: 2 · 38: 3 · 40: 3 · 42: 2 · 44: 1', href: '#' },
  ],
};

const vazio = (d: (typeof dias)[number]) => ({ ...d, receita: 0, pedidos: 0, pecas: 0, ticket: 0, novos: 0, cancelados: 0 });

export const ComVendas: StoryObj<typeof Painel> = { args: { dados: demo }, render: (a) => <div className="bg-[#f5efec] p-6"><Painel {...a} /></div> };
export const LojaNova: StoryObj<typeof Painel> = {
  args: { dados: { ...demo, porDia: dias.map(vazio), porSecao: [], porTamanho: [], maisVendidas: [], status: { confirmados: 0, novos: 0, cancelados: 0 } } },
  render: (a) => <div className="bg-[#f5efec] p-6"><Painel {...a} /></div>,
};
