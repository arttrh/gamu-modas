import type { Meta, StoryObj } from '@storybook/react-vite';
import { useLayoutEffect, useRef, useState } from 'react';

/**
 * A vitrine é feita em Astro (Storybook não renderiza .astro). Aqui ficam as mesmas
 * classes e receitas do transitions.dev usadas nela, para ver tudo num lugar só.
 * Fonte: src/styles/global.css (.botao*, .titulo-secao) e src/styles/transitions.css.
 */
const meta: Meta = { title: 'Vitrine/Primitivas e transições' };
export default meta;

export const Botoes: StoryObj = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <button className="botao botao-escuro">Pôr na sacola</button>
      <button className="botao botao-claro">Ver a loja</button>
      <button className="botao botao-escuro botao-sm">Pequeno</button>
      <button className="botao botao-escuro" disabled>Esgotado</button>
    </div>
  ),
};

export const Tipografia: StoryObj = {
  render: () => (
    <div className="flex flex-col gap-6">
      <h1 className="text-[clamp(2.6rem,8vw,6rem)] leading-[0.92] font-medium tracking-[-0.04em]">
        Jeans é sempre uma <em className="font-display font-normal text-ouro-texto italic">boa ideia.</em>
      </h1>
      <h2 className="titulo-secao">
        Em alta <em>agora</em>
      </h2>
      <p className="max-w-prose leading-relaxed text-cacau">Texto de apoio em cacau sobre linho (contraste ≥ 4,5:1).</p>
    </div>
  ),
};

function Abas() {
  const nomes = ['Tudo', 'Jeans', 'Conjuntos', 'Vestidos'];
  const [ativa, setAtiva] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const pill = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const t = refs.current[ativa];
    if (t && pill.current) {
      pill.current.style.transform = `translateX(${t.offsetLeft - 3}px)`;
      pill.current.style.width = `${t.offsetWidth}px`;
    }
  }, [ativa]);
  return (
    <div className="t-tabs" role="tablist" style={{ border: '1px solid #e6d6cf' }}>
      <span className="t-tabs-pill" ref={pill} aria-hidden="true" />
      {nomes.map((n, i) => (
        <button key={n} ref={(el) => { refs.current[i] = el; }} className="t-tab" role="tab" aria-selected={i === ativa} onClick={() => setAtiva(i)}>
          {n}
        </button>
      ))}
    </div>
  );
}
export const AbasDeslizantes: StoryObj = { name: 'transitions.dev · Tabs sliding', render: () => <Abas /> };

function Selo() {
  const [n, setN] = useState(0);
  return (
    <div className="flex items-center gap-6">
      <span className="relative flex h-11 items-center gap-2 rounded-full bg-tinta px-5 text-sm text-linho">
        Sacola
        <span key={n} className="t-badge" data-open={n > 0}>
          <span className="t-badge-dot">
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-ouro-claro px-1 text-xs font-semibold text-tinta ring-2 ring-linho">{n}</span>
          </span>
        </span>
      </span>
      <button className="botao botao-claro botao-sm" onClick={() => setN(n + 1)}>+1 peça</button>
      <button className="botao botao-claro botao-sm" onClick={() => setN(0)}>Esvaziar</button>
    </div>
  );
}
export const SeloDaSacola: StoryObj = { name: 'transitions.dev · Notification badge', render: () => <Selo /> };

function Provador() {
  const [tam, setTam] = useState<string | null>(null);
  const [erro, setErro] = useState(false);
  const [chave, setChave] = useState(0);
  const [ok, setOk] = useState(false);
  return (
    <div className="flex max-w-sm flex-col gap-4">
      <div className={`t-input-wrap ${erro ? 'is-error' : ''}`}>
        <div key={chave} className={`t-input flex gap-2 ${erro ? 'is-shaking' : ''}`}>
          {['P', 'M', 'G'].map((t) => (
            <button
              key={t}
              onClick={() => { setTam(t); setErro(false); }}
              className={`flex h-12 min-w-12 items-center justify-center rounded-full border px-4 text-sm font-medium ${tam === t ? 'border-tinta bg-tinta text-linho' : 'border-tinta/20 bg-white/60'}`}
            >
              {t}
            </button>
          ))}
        </div>
        <p className="t-error-msg mt-2 text-sm font-medium text-[#9c1426]">Escolha um tamanho primeiro.</p>
      </div>
      <button
        className="botao botao-escuro"
        onClick={() => {
          if (!tam) { setErro(true); setChave((c) => c + 1); return; }
          setOk(true); setChave((c) => c + 1);
        }}
      >
        {ok && (
          <span key={chave} className="t-success-check" data-state="in">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M3.5 9.5l3.5 3.5 7.5-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
        )}
        {ok ? 'Na sacola' : 'Pôr na sacola'}
      </button>
    </div>
  );
}
export const CompraRapida: StoryObj = { name: 'transitions.dev · Error shake + Success check', render: () => <Provador /> };

export const CardProduto: StoryObj = {
  name: 'Card de produto (marcação do CardProduto.astro)',
  render: () => (
    <article className="group relative flex w-64 flex-col">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[18px] bg-areia">
        <span className="absolute top-3 left-3 rounded-full bg-[#9c1426] px-2.5 py-1 text-xs font-semibold text-white">-13%</span>
      </div>
      <div className="mt-3 flex items-start justify-between gap-3">
        <h3 className="text-[0.97rem] leading-snug font-medium">Conjunto Vermelho Franzido</h3>
        <p className="flex flex-col items-end tabular-nums">
          <span className="font-semibold text-[#9c1426]">R$ 199,90</span>
          <s className="text-xs text-cacau">R$ 229,90</s>
        </p>
      </div>
      <p className="mt-1 mb-4 flex gap-2 text-sm text-cacau"><span>P</span><span>M</span><span className="line-through opacity-50">G</span></p>
      <span className="mt-auto flex h-11 items-center justify-center rounded-full bg-tinta text-sm font-medium text-linho">Escolher tamanho</span>
    </article>
  ),
};
