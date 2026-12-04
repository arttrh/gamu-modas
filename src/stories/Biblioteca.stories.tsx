import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/tremor/Badge';
import { BarList } from '@/components/tremor/BarList';
import { Card } from '@/components/tremor/Card';
import { ProgressBar } from '@/components/tremor/ProgressBar';

/** Componentes de biblioteca instalados (sem mudança de estilo): shadcn/ui e Tremor Raw. */
const meta: Meta = { title: 'Bibliotecas/Componentes' };
export default meta;

export const BotaoShadcn: StoryObj = {
  name: 'shadcn · Button',
  render: () => (
    <div className="flex flex-wrap gap-3">
      <Button>Pôr na sacola</Button>
      <Button variant="outline">Ver detalhes</Button>
      <Button variant="secondary">Secundário</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="destructive">Remover</Button>
      <Button disabled>Desativado</Button>
    </div>
  ),
};

export const CardKpiTremor: StoryObj = {
  name: 'Tremor · Card de KPI',
  render: () => (
    <div className="grid max-w-3xl grid-cols-2 gap-3">
      <Card>
        <p className="text-sm text-[#6e5a55]">Faturado</p>
        <p className="mt-2 text-3xl font-semibold">R$ 1.249,40</p>
      </Card>
      <Card>
        <div className="flex justify-between">
          <p className="text-sm text-[#6e5a55]">Esgotados</p>
          <Badge variant="warning">ver</Badge>
        </div>
        <p className="mt-2 text-3xl font-semibold">2</p>
      </Card>
    </div>
  ),
};

export const BadgesTremor: StoryObj = {
  name: 'Tremor · Badge',
  render: () => (
    <div className="flex gap-2">
      <Badge>default</Badge>
      <Badge variant="neutral">neutral</Badge>
      <Badge variant="success">success</Badge>
      <Badge variant="warning">warning</Badge>
      <Badge variant="error">error</Badge>
    </div>
  ),
};

export const ProgressoEBarList: StoryObj = {
  name: 'Tremor · ProgressBar e BarList',
  render: () => (
    <Card className="max-w-md">
      <ProgressBar value={64} variant="neutral" label="64%" />
      <BarList
        className="mt-5"
        data={[
          { name: 'Colete Jeans Decote V', value: 12 },
          { name: 'Calça Wide Leg Clara', value: 8 },
          { name: 'Conjunto Vermelho Franzido', value: 5 },
        ]}
        valueFormatter={(v) => `${v} un.`}
      />
    </Card>
  ),
};
