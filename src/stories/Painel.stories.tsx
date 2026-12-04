import type { Meta, StoryObj } from '@storybook/react-vite';
import Painel, { type DadosPainel } from '@/components/admin/Painel';

/** Dashboard do /admin (Tremor + Recharts). Dados de demonstração. */
const meta: Meta<typeof Painel> = { title: 'Admin/Painel', component: Painel, parameters: { layout: 'fullscreen' } };
export default meta;

const dias = Array.from({ length: 14 }, (_, i) => ({
  dia: `${String(20 + (i % 11)).padStart(2, '0')}/11`,
  total: [0, 149.9, 0, 339.8, 189.9, 0, 0, 229.9, 499.7, 0, 149.9, 199.9, 0, 379.8][i],
  pedidos: [0, 1, 0, 2, 1, 0, 0, 1, 3, 0, 1, 1, 0, 2][i],
}));

const demo: DadosPainel = {
  kpis: [
    { rotulo: 'Pedidos novos', valor: '3', detalhe: 'aguardando confirmação', href: '#', tom: 'alerta' },
    { rotulo: 'Faturado', valor: 'R$ 2.139,10', detalhe: '13 pedidos confirmados', href: '#' },
    { rotulo: 'À venda', valor: '8', detalhe: '9 cadastrados', href: '#' },
    { rotulo: 'Esgotados', valor: '0', detalhe: 'sem estoque', href: '#', tom: 'ok' },
  ],
  vendasPorDia: dias,
  maisPedidas: [
    { name: 'Colete Jeans Decote V', value: 6 },
    { name: 'Calça Wide Leg Clara', value: 4 },
    { name: 'Conjunto Vermelho Franzido', value: 3 },
  ],
  estoque: [
    { nome: 'Conjunto Vermelho', unidades: 4, tamanhos: 'P: 1 · M: 2 · G: 1', href: '#' },
    { nome: 'Colete Jeans Decote V', unidades: 9, tamanhos: 'P: 3 · M: 4 · G: 2', href: '#' },
    { nome: 'Calça Wide Leg Clara', unidades: 11, tamanhos: '36: 2 · 38: 3 · 40: 3 · 42: 2 · 44: 1', href: '#' },
  ],
  conversao: { confirmados: 13, total: 16 },
};

export const ComVendas: StoryObj<typeof Painel> = { args: { dados: demo }, render: (a) => <div className="bg-[#f5efec] p-6"><Painel {...a} /></div> };
export const LojaNova: StoryObj<typeof Painel> = {
  args: { dados: { ...demo, vendasPorDia: dias.map((d) => ({ ...d, total: 0, pedidos: 0 })), maisPedidas: [], conversao: { confirmados: 0, total: 0 } } },
  render: (a) => <div className="bg-[#f5efec] p-6"><Painel {...a} /></div>,
};
