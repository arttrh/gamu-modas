import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

/**
 * A vitrine é feita em Astro (Storybook não renderiza .astro). Aqui ficam as mesmas
 * classes do mundo "catálogo marcado" e as receitas do transitions.dev usadas nela.
 * Fonte: src/styles/global.css (.botao*, .selo-foto, .caneta, .chave, .codigo...) e src/styles/transitions.css.
 */
const meta: Meta = { title: 'Vitrine/Catálogo marcado' };
export default meta;

export const Botoes: StoryObj = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <button className="botao botao-escuro">Pôr na sacola</button>
      <button className="botao">Como chegar</button>
      <button className="botao" aria-pressed="true">Selecionado</button>
      <button className="botao botao-escuro botao-sm">Sacola</button>
      <button className="botao botao-escuro" disabled>Esgotado</button>
    </div>
  ),
};

export const Tipografia: StoryObj = {
  render: () => (
    <div className="flex flex-col gap-5">
      <h1 className="gotico text-[clamp(4rem,12vw,8rem)] leading-[0.86]">Jeans é sempre uma boa ideia.</h1>
      <h2 className="titulo-secao">Em destaque</h2>
      <p className="rotulo">Tamanho</p>
      <p className="codigo">J-01 · R$ 189,90</p>
      <p className="max-w-prose leading-relaxed text-cacau">Texto de apoio em cacau sobre papel areia (contraste ≥ 4,5:1).</p>
      <div className="flex items-center gap-3">
        <span className="chave">J</span>
        <span className="gotico text-[2rem]">Jeans</span>
      </div>
    </div>
  ),
};

const caneta = 'M62 6C30 5 6 26 7 60c1 33 27 55 56 54 31-1 52-24 51-55C113 30 92 9 60 9 44 10 31 15 22 24';

function SeloPeca({ esgotado = false }: { esgotado?: boolean }) {
  const [marcada, setMarcada] = useState(false);
  return (
    <article className="selo relative w-52" data-marcada={String(marcada)}>
      <div className="selo-foto relative">
        <div className="h-full w-full bg-rose-po/60" />
        {esgotado && (
          <svg className="pointer-events-none absolute inset-0 h-full w-full text-tinta" viewBox="0 0 100 100" fill="none" preserveAspectRatio="none" aria-hidden="true">
            <path d="M6 12C30 38 62 70 95 92" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            <path d="M93 9C66 33 38 64 7 90" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
        )}
        <svg className="caneta" viewBox="0 0 120 120" fill="none" preserveAspectRatio="none" aria-hidden="true">
          <path d={caneta} pathLength={1} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <h3 className="mt-2 flex gap-2">
        <span className="codigo">J-01</span>
        <span className="gotico text-[1.3rem] leading-none uppercase">Calça Wide Leg</span>
      </h3>
      <p className="codigo mt-1">{esgotado ? 'Esgotado' : 'R$ 189,90'}</p>
      {!esgotado && (
        <button className="botao botao-sm mt-2" aria-pressed={marcada} onClick={() => setMarcada(!marcada)}>
          {marcada ? 'Desmarcar' : 'Marcar (sacola)'}
        </button>
      )}
    </article>
  );
}
export const Selos: StoryObj = {
  name: 'Selo de peça · círculo de caneta e risco de esgotado',
  render: () => (
    <div className="flex flex-wrap gap-8">
      <SeloPeca />
      <SeloPeca esgotado />
    </div>
  ),
};

function Selo() {
  const [n, setN] = useState(0);
  return (
    <div className="flex items-center gap-6">
      <span className="relative flex h-11 items-center gap-2 botao botao-escuro botao-sm">
        Sacola
        <span key={n} className="t-badge" data-open={n > 0}>
          <span className="t-badge-dot">
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-ouro-claro px-1 text-xs font-semibold text-tinta ring-2 ring-linho">{n}</span>
          </span>
        </span>
      </span>
      <button className="botao botao-sm" onClick={() => setN(n + 1)}>+1 peça</button>
      <button className="botao botao-sm" onClick={() => setN(0)}>Esvaziar</button>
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
              className={`flex h-12 min-w-12 items-center justify-center codigo rounded-[3px] border-[1.5px] px-4 ${tam === t ? 'border-tinta bg-tinta text-linho' : 'border-tinta bg-linho'}`}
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
