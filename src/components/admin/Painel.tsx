import { useMemo, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Badge } from '@/components/tremor/Badge';
import { BarList } from '@/components/tremor/BarList';
import { Card } from '@/components/tremor/Card';

/** Dados já calculados no servidor (src/pages/admin/index.astro, via src/server/relatorios.ts). */
export interface DadosPainel {
  dias: number;
  kpis: {
    rotulo: string;
    valor: string;
    detalhe: string;
    href: string;
    /** variação % contra o período anterior (null = sem base) */
    variacao?: number | null;
    tom?: 'alerta' | 'ok' | 'neutro';
  }[];
  porDia: { dia: string; receita: number; pedidos: number; pecas: number; ticket: number; novos: number; cancelados: number }[];
  porSecao: { nome: string; pecas: number; receita: number }[];
  porTamanho: { nome: string; pecas: number; receita: number }[];
  status: { confirmados: number; novos: number; cancelados: number };
  maisVendidas: { name: string; value: number; href?: string }[];
  estoque: { nome: string; unidades: number; tamanhos: string; href: string }[];
}

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const brlCurto = (v: number) => (v >= 1000 ? `R$ ${(v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}k` : `R$ ${Math.round(v)}`);
const TINTA = '#221a18';
const OURO = '#b08a4e';
const ROSE = '#d9ae9f';
const LINHA = '#e6d6cf';
const CACAU = '#6e5a55';
const VERDE = '#1f7a3a';

const tomBadge = { alerta: 'warning', ok: 'success', neutro: 'neutral' } as const;

const METRICAS = [
  { id: 'receita', nome: 'Receita', fmt: (v: number) => brl.format(v), eixo: brlCurto },
  { id: 'pedidos', nome: 'Pedidos', fmt: (v: number) => `${v} pedido(s)`, eixo: (v: number) => String(v) },
  { id: 'pecas', nome: 'Peças', fmt: (v: number) => `${v} peça(s)`, eixo: (v: number) => String(v) },
  { id: 'ticket', nome: 'Ticket médio', fmt: (v: number) => brl.format(v), eixo: brlCurto },
] as const;
type Metrica = (typeof METRICAS)[number]['id'];

function CabecalhoCard({ titulo, sub, planilha }: { titulo: string; sub?: string; planilha?: string }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 className="text-lg font-medium text-[#221a18]">{titulo}</h2>
        {sub && <p className="text-sm text-[#6e5a55]">{sub}</p>}
      </div>
      {planilha && (
        <a href={planilha} className="shrink-0 rounded-full border border-[#e6d6cf] px-3 py-1 text-xs text-[#221a18] hover:border-[#221a18]">
          Ver planilha
        </a>
      )}
    </div>
  );
}

function DicaDia({ active, payload, label }: { active?: boolean; payload?: { payload: DadosPainel['porDia'][number] }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="min-w-44 rounded-lg border border-[#e6d6cf] bg-white px-3 py-2 text-sm shadow-[0_8px_24px_-12px_rgba(34,26,24,0.35)]">
      <p className="mb-1 font-medium text-[#221a18]">{label}</p>
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 tabular-nums">
        <dt className="text-[#6e5a55]">Receita</dt>
        <dd className="text-right font-medium">{brl.format(d.receita)}</dd>
        <dt className="text-[#6e5a55]">Pedidos</dt>
        <dd className="text-right">{d.pedidos}</dd>
        <dt className="text-[#6e5a55]">Peças</dt>
        <dd className="text-right">{d.pecas}</dd>
        <dt className="text-[#6e5a55]">Ticket médio</dt>
        <dd className="text-right">{d.pedidos ? brl.format(d.ticket) : '—'}</dd>
        {(d.novos > 0 || d.cancelados > 0) && (
          <>
            <dt className="text-[#6e5a55]">Em aberto / cancel.</dt>
            <dd className="text-right">
              {d.novos} / {d.cancelados}
            </dd>
          </>
        )}
      </dl>
    </div>
  );
}

function DicaSimples({ active, payload, label }: { active?: boolean; payload?: { payload: { pecas: number; receita: number } }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-lg border border-[#e6d6cf] bg-white px-3 py-2 text-sm shadow-[0_8px_24px_-12px_rgba(34,26,24,0.35)]">
      <p className="font-medium">{label}</p>
      <p className="tabular-nums">{brl.format(d.receita)}</p>
      <p className="text-xs text-[#6e5a55] tabular-nums">{d.pecas} peça(s)</p>
    </div>
  );
}

function Variacao({ v }: { v?: number | null }) {
  if (v === undefined) return null;
  if (v === null) return <span className="text-xs text-[#6e5a55]">sem base anterior</span>;
  const cor = v > 0 ? VERDE : v < 0 ? '#9c1426' : CACAU;
  return (
    <span className="text-xs font-medium tabular-nums" style={{ color: cor }}>
      {v > 0 ? '▲' : v < 0 ? '▼' : '•'} {Math.abs(v)}% vs anterior
    </span>
  );
}

export default function Painel({ dados }: { dados: DadosPainel }) {
  const { kpis, porDia, porSecao, porTamanho, status, maisVendidas, estoque, dias } = dados;
  const [metrica, setMetrica] = useState<Metrica>('receita');
  const m = METRICAS.find((x) => x.id === metrica)!;
  const semVendas = porDia.every((d) => d.pedidos === 0);
  const media = useMemo(() => {
    const comVenda = porDia.filter((d) => d.pedidos > 0);
    if (metrica === 'ticket') return comVenda.length ? comVenda.reduce((s, d) => s + d.ticket, 0) / comVenda.length : 0;
    return porDia.reduce((s, d) => s + d[metrica], 0) / porDia.length;
  }, [porDia, metrica]);
  const totalStatus = status.confirmados + status.novos + status.cancelados;
  const pct = (n: number) => (totalStatus ? Math.round((n / totalStatus) * 100) : 0);
  const q = `dias=${dias}`;

  return (
    <div className="flex flex-col gap-4">
      {/* KPIs: cada contador abre a planilha correspondente */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((k) => (
          <a key={k.rotulo} href={k.href} className="group rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2">
            <Card className="flex h-full flex-col transition-colors group-hover:border-[#221a18]">
              <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
                <p className="min-w-0 text-sm text-[#6e5a55]">{k.rotulo}</p>
                {k.tom && k.tom !== 'neutro' && <Badge variant={tomBadge[k.tom]}>{k.tom === 'alerta' ? 'ver' : 'ok'}</Badge>}
              </div>
              <p className="mt-2 whitespace-nowrap text-2xl font-semibold tracking-[-0.03em] text-[#221a18] tabular-nums sm:text-3xl xl:text-[1.65rem]">{k.valor}</p>
              <p className="mt-1 text-xs text-[#6e5a55]">{k.detalhe}</p>
              <div className="mt-auto pt-2">
                <Variacao v={k.variacao} />
              </div>
            </Card>
          </a>
        ))}
      </div>

      {/* Série por dia, com troca de métrica e linha de média */}
      <Card>
        <CabecalhoCard titulo={`${m.nome} por dia`} sub={`Pedidos confirmados nos últimos ${dias} dias. Passe o mouse num dia para ver tudo.`} planilha={`/admin/planilha?aba=dias&${q}`} />
        <div className="mt-4 flex flex-wrap gap-1" role="tablist" aria-label="Métrica do gráfico">
          {METRICAS.map((x) => (
            <button
              key={x.id}
              type="button"
              role="tab"
              aria-selected={x.id === metrica}
              onClick={() => setMetrica(x.id)}
              className="rounded-full border border-[#e6d6cf] px-3 py-1.5 text-sm transition-colors hover:border-[#221a18] aria-selected:border-[#221a18] aria-selected:bg-[#221a18] aria-selected:text-[#faf5f2]"
            >
              {x.nome}
            </button>
          ))}
        </div>
        {semVendas ? (
          <p className="mt-10 mb-8 text-sm text-[#6e5a55]">Ainda sem vendas confirmadas nesse período. Quando você confirmar um pedido, ele entra no gráfico.</p>
        ) : (
          <div className="mt-4 h-64 sm:h-72" role="img" aria-label={`Gráfico de ${m.nome.toLowerCase()} por dia nos últimos ${dias} dias`}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={porDia} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="preenchimento" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={OURO} stopOpacity={0.28} />
                    <stop offset="100%" stopColor={OURO} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={LINHA} vertical={false} />
                <XAxis dataKey="dia" tick={{ fill: CACAU, fontSize: 12 }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={18} />
                <YAxis tick={{ fill: CACAU, fontSize: 12 }} tickLine={false} axisLine={false} width={60} tickFormatter={m.eixo} allowDecimals={metrica === 'receita' || metrica === 'ticket'} />
                <Tooltip content={<DicaDia />} cursor={{ stroke: CACAU, strokeDasharray: '3 3' }} />
                {media > 0 && (
                  <ReferenceLine
                    y={media}
                    stroke={TINTA}
                    strokeDasharray="4 4"
                    label={{ value: `média ${m.eixo(media)}`, position: 'insideTopRight', fill: CACAU, fontSize: 11 }}
                  />
                )}
                <Area type="monotone" dataKey={metrica} stroke={OURO} strokeWidth={2} fill="url(#preenchimento)" activeDot={{ r: 4, fill: TINTA }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Por seção */}
        <Card>
          <CabecalhoCard titulo="Vendas por seção" sub="Receita confirmada no período." planilha={`/admin/planilha?aba=pecas&${q}`} />
          {porSecao.length ? (
            <div className="mt-4" style={{ height: Math.max(150, porSecao.length * 42) }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={porSecao} layout="vertical" margin={{ top: 0, right: 24, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke={LINHA} horizontal={false} />
                  <XAxis type="number" tick={{ fill: CACAU, fontSize: 12 }} tickLine={false} axisLine={false} tickFormatter={brlCurto} />
                  <YAxis type="category" dataKey="nome" width={92} tick={{ fill: TINTA, fontSize: 12 }} tickLine={false} axisLine={false} />
                  <Tooltip content={<DicaSimples />} cursor={{ fill: '#f1e8e3' }} />
                  <Bar dataKey="receita" radius={[0, 4, 4, 0]} barSize={18}>
                    {porSecao.map((_, i) => (
                      <Cell key={i} fill={i === 0 ? TINTA : ROSE} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="mt-4 text-sm text-[#6e5a55]">Aparece depois da primeira venda confirmada.</p>
          )}
        </Card>

        {/* Por tamanho */}
        <Card>
          <CabecalhoCard titulo="Tamanhos mais vendidos" sub="Peças confirmadas por tamanho." planilha={`/admin/planilha?aba=pedidos&${q}`} />
          {porTamanho.length ? (
            <div className="mt-4 h-[180px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={porTamanho} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke={LINHA} vertical={false} />
                  <XAxis dataKey="nome" tick={{ fill: TINTA, fontSize: 12 }} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: CACAU, fontSize: 12 }} tickLine={false} axisLine={false} width={32} />
                  <Tooltip content={<DicaSimples />} cursor={{ fill: '#f1e8e3' }} />
                  <Bar dataKey="pecas" fill={OURO} radius={[4, 4, 0, 0]} barSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="mt-4 text-sm text-[#6e5a55]">Aparece depois da primeira venda confirmada.</p>
          )}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
        {/* Status dos pedidos */}
        <Card className="flex flex-col gap-4">
          <CabecalhoCard titulo="Status dos pedidos" sub={`${totalStatus} pedido(s) no período.`} planilha={`/admin/planilha?aba=pedidos&${q}`} />
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#f1e8e3]" role="img" aria-label={`Confirmados ${pct(status.confirmados)}%, em aberto ${pct(status.novos)}%, cancelados ${pct(status.cancelados)}%`}>
            <span style={{ width: `${pct(status.confirmados)}%`, background: TINTA }} />
            <span style={{ width: `${pct(status.novos)}%`, background: OURO }} />
            <span style={{ width: `${pct(status.cancelados)}%`, background: ROSE }} />
          </div>
          <dl className="grid grid-cols-3 gap-2 text-sm">
            {[
              { nome: 'Confirmados', n: status.confirmados, cor: TINTA },
              { nome: 'Em aberto', n: status.novos, cor: OURO },
              { nome: 'Cancelados', n: status.cancelados, cor: ROSE },
            ].map((s) => (
              <div key={s.nome}>
                <dt className="flex items-center gap-1.5 text-[#6e5a55]">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.cor }} />
                  {s.nome}
                </dt>
                <dd className="mt-0.5 text-xl font-semibold tabular-nums">
                  {s.n} <span className="text-xs font-normal text-[#6e5a55]">{pct(s.n)}%</span>
                </dd>
              </div>
            ))}
          </dl>
        </Card>

        {/* Mais vendidas */}
        <Card>
          <CabecalhoCard titulo="Peças mais vendidas" sub="Unidades confirmadas no período." planilha={`/admin/planilha?aba=pecas&${q}`} />
          {maisVendidas.length ? (
            <BarList className="mt-4" data={maisVendidas} valueFormatter={(v) => `${v} un.`} />
          ) : (
            <p className="mt-4 text-sm text-[#6e5a55]">Aparece aqui depois das primeiras vendas confirmadas.</p>
          )}
        </Card>
      </div>

      {/* Estoque por peça */}
      <Card>
        <CabecalhoCard titulo="Estoque por peça" sub="Unidades somando todos os tamanhos. As menores primeiro." planilha="/admin/planilha?aba=estoque" />
        {estoque.length ? (
          <div className="mt-4" style={{ height: Math.max(160, estoque.length * 34) }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={estoque} layout="vertical" margin={{ top: 0, right: 24, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={LINHA} horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fill: CACAU, fontSize: 12 }} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="nome" width={170} tick={{ fill: TINTA, fontSize: 12 }} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: '#f1e8e3' }}
                  formatter={(v) => [`${v} un.`, 'Estoque']}
                  labelFormatter={(l, p) => `${l} · ${p?.[0]?.payload?.tamanhos ?? ''}`}
                  contentStyle={{ borderRadius: 8, borderColor: LINHA, fontSize: 13 }}
                />
                <Bar dataKey="unidades" radius={[0, 4, 4, 0]} barSize={16}>
                  {estoque.map((e, i) => (
                    <Cell key={i} fill={e.unidades === 0 ? '#9c1426' : e.unidades <= 3 ? OURO : TINTA} />
                  ))}
                </Bar>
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
