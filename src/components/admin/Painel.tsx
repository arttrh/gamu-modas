import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Badge } from '@/components/tremor/Badge';
import { BarList } from '@/components/tremor/BarList';
import { Card } from '@/components/tremor/Card';
import { ProgressBar } from '@/components/tremor/ProgressBar';

/** Dados já calculados no servidor (src/pages/admin/index.astro). */
export interface DadosPainel {
  kpis: { rotulo: string; valor: string; detalhe: string; href: string; tom?: 'alerta' | 'ok' | 'neutro' }[];
  vendasPorDia: { dia: string; total: number; pedidos: number }[];
  maisPedidas: { name: string; value: number; href?: string }[];
  estoque: { nome: string; unidades: number; tamanhos: string; href: string }[];
  conversao: { confirmados: number; total: number };
}

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const TINTA = '#221a18';
const OURO = '#b08a4e';
const LINHA = '#e6d6cf';
const CACAU = '#6e5a55';

const tomBadge = { alerta: 'warning', ok: 'success', neutro: 'neutral' } as const;

function DicaGrafico({ active, payload, label }: { active?: boolean; payload?: { value: number; dataKey: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  const total = payload.find((p) => p.dataKey === 'total')?.value ?? 0;
  const pedidos = payload.find((p) => p.dataKey === 'pedidos')?.value;
  return (
    <div className="rounded-lg border border-[#e6d6cf] bg-white px-3 py-2 text-sm shadow-[0_8px_24px_-12px_rgba(34,26,24,0.35)]">
      <p className="text-[#6e5a55]">{label}</p>
      <p className="font-semibold tabular-nums">{brl.format(total)}</p>
      {pedidos != null && <p className="text-xs text-[#6e5a55]">{pedidos} pedido(s)</p>}
    </div>
  );
}

export default function Painel({ dados }: { dados: DadosPainel }) {
  const { kpis, vendasPorDia, maisPedidas, estoque, conversao } = dados;
  const semVendas = vendasPorDia.every((d) => d.total === 0);
  const taxa = conversao.total ? Math.round((conversao.confirmados / conversao.total) * 100) : 0;

  return (
    <div className="flex flex-col gap-4">
      {/* KPIs (Tremor Card + Badge) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((k) => (
          <a key={k.rotulo} href={k.href} className="group rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2">
            <Card className="h-full transition-colors group-hover:border-[#221a18]">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm text-[#6e5a55]">{k.rotulo}</p>
                {k.tom && k.tom !== 'neutro' && (
                  <Badge variant={tomBadge[k.tom]}>{k.tom === 'alerta' ? 'ver' : 'ok'}</Badge>
                )}
              </div>
              <p className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-[#221a18] tabular-nums">{k.valor}</p>
              <p className="mt-1 text-xs text-[#6e5a55]">{k.detalhe}</p>
            </Card>
          </a>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        {/* Vendas confirmadas por dia (Recharts) */}
        <Card>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-medium text-[#221a18]">Vendas confirmadas · 14 dias</h2>
            <p className="text-sm text-[#6e5a55] tabular-nums">{brl.format(vendasPorDia.reduce((s, d) => s + d.total, 0))}</p>
          </div>
          {semVendas ? (
            <p className="mt-10 mb-8 text-sm text-[#6e5a55]">
              Ainda sem vendas confirmadas nesse período. Quando você confirmar um pedido, ele entra no gráfico.
            </p>
          ) : (
            <div className="mt-4 h-56" role="img" aria-label="Gráfico de vendas confirmadas por dia nos últimos 14 dias">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={vendasPorDia} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="vendasFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={OURO} stopOpacity={0.28} />
                      <stop offset="100%" stopColor={OURO} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={LINHA} vertical={false} />
                  <XAxis dataKey="dia" tick={{ fill: CACAU, fontSize: 12 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                  <YAxis
                    tick={{ fill: CACAU, fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                    width={56}
                    tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 100) / 10}k` : String(v))}
                  />
                  <Tooltip content={<DicaGrafico />} cursor={{ stroke: CACAU, strokeDasharray: '3 3' }} />
                  <Area type="monotone" dataKey="total" stroke={OURO} strokeWidth={2} fill="url(#vendasFill)" />
                  <Area type="monotone" dataKey="pedidos" stroke="transparent" fill="transparent" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        {/* Pedidos confirmados (Tremor ProgressBar) + peças mais pedidas (Tremor BarList) */}
        <Card className="flex flex-col gap-5">
          <div>
            <div className="flex items-baseline justify-between">
              <h2 className="text-lg font-medium text-[#221a18]">Pedidos confirmados</h2>
              <p className="text-sm text-[#6e5a55] tabular-nums">
                {conversao.confirmados} de {conversao.total}
              </p>
            </div>
            <ProgressBar className="mt-3" value={taxa} variant="neutral" label={`${taxa}%`} />
          </div>
          <div>
            <h3 className="text-sm font-medium text-[#221a18]">Peças mais pedidas</h3>
            {maisPedidas.length ? (
              <BarList className="mt-3" data={maisPedidas} valueFormatter={(v) => `${v} un.`} />
            ) : (
              <p className="mt-2 text-sm text-[#6e5a55]">Aparece aqui depois dos primeiros pedidos.</p>
            )}
          </div>
        </Card>
      </div>

      {/* Estoque por peça (Recharts) */}
      <Card>
        <h2 className="text-lg font-medium text-[#221a18]">Estoque por peça</h2>
        <p className="text-sm text-[#6e5a55]">Unidades somando todos os tamanhos. As menores primeiro.</p>
        {estoque.length ? (
          <div className="mt-4" style={{ height: Math.max(160, estoque.length * 34) }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={estoque} layout="vertical" margin={{ top: 0, right: 24, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={LINHA} horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fill: CACAU, fontSize: 12 }} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="nome" width={130} tick={{ fill: TINTA, fontSize: 12 }} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: '#f1e8e3' }}
                  formatter={(v) => [`${v} un.`, 'Estoque']}
                  labelFormatter={(l, p) => `${l} · ${p?.[0]?.payload?.tamanhos ?? ''}`}
                  contentStyle={{ borderRadius: 8, borderColor: LINHA, fontSize: 13 }}
                />
                <Bar dataKey="unidades" fill={TINTA} radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="mt-4 text-sm text-[#6e5a55]">Nenhuma peça ativa.</p>
        )}
      </Card>
    </div>
  );
}
