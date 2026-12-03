/**
 * Armazenamento chave-valor com dois motores:
 *  - Upstash Redis (produção, via REST — integração "Upstash Redis" da Vercel)
 *  - Arquivo local .data/db.json (desenvolvimento, sem configurar nada)
 * Sem Redis em produção, o site continua funcionando só com leitura (catálogo de exemplo)
 * e o admin avisa que falta configurar o banco.
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { emProducao, env } from './env';

const url = () => env('KV_REST_API_URL') ?? env('UPSTASH_REDIS_REST_URL');
const token = () => env('KV_REST_API_TOKEN') ?? env('UPSTASH_REDIS_REST_TOKEN');

export const bancoConfigurado = () => !!(url() && token());
/** Em produção sem Redis não dá para gravar com segurança. */
export const bancoGravavel = () => bancoConfigurado() || !emProducao;

type Valor = string;

async function redis<T = unknown>(...comando: (string | number)[]): Promise<T> {
  const r = await fetch(url()!, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(comando),
  });
  if (!r.ok) throw new Error(`Redis ${r.status}`);
  const dados = (await r.json()) as { result: T; error?: string };
  if (dados.error) throw new Error(dados.error);
  return dados.result;
}

// ───────── motor em arquivo (dev) ─────────
const ARQUIVO = path.join(process.cwd(), '.data', 'db.json');
interface Banco {
  chaves: Record<string, Valor>;
  listas: Record<string, string[]>;
  contadores: Record<string, { n: number; ate: number }>;
}
const memoria: Banco = { chaves: {}, listas: {}, contadores: {} };
let carregado = false;
let fila: Promise<unknown> = Promise.resolve();

async function carregar() {
  if (carregado) return;
  carregado = true;
  try {
    Object.assign(memoria, JSON.parse(await fs.readFile(ARQUIVO, 'utf8')));
  } catch {}
}
async function persistir() {
  try {
    await fs.mkdir(path.dirname(ARQUIVO), { recursive: true });
    await fs.writeFile(ARQUIVO, JSON.stringify(memoria));
  } catch {}
}
/** Serializa operações para não corromper o arquivo. */
function local<T>(fn: () => T | Promise<T>, grava = false): Promise<T> {
  const p = fila.then(async () => {
    await carregar();
    const r = await fn();
    if (grava) await persistir();
    return r;
  });
  fila = p.catch(() => {});
  return p;
}

// ───────── API pública ─────────
export const kv = {
  async get(chave: string): Promise<string | null> {
    if (bancoConfigurado()) return redis<string | null>('GET', chave);
    return local(() => memoria.chaves[chave] ?? null);
  },
  async set(chave: string, valor: string): Promise<void> {
    if (bancoConfigurado()) await redis('SET', chave, valor);
    else await local(() => void (memoria.chaves[chave] = valor), true);
  },
  async del(chave: string): Promise<void> {
    if (bancoConfigurado()) await redis('DEL', chave);
    else
      await local(() => {
        delete memoria.chaves[chave];
      }, true);
  },
  /** Soma 1 ao contador; ele expira `segundos` após a primeira contagem. Devolve o valor atual. */
  async incr(chave: string, segundos: number): Promise<number> {
    if (bancoConfigurado()) {
      const n = await redis<number>('INCR', chave);
      if (n === 1) await redis('EXPIRE', chave, segundos);
      return n;
    }
    return local(() => {
      const agora = Date.now();
      const c = memoria.contadores[chave];
      if (!c || c.ate < agora) memoria.contadores[chave] = { n: 1, ate: agora + segundos * 1000 };
      else c.n++;
      return memoria.contadores[chave].n;
    });
  },
  async lpush(chave: string, valor: string, maximo = 1000): Promise<void> {
    if (bancoConfigurado()) {
      await redis('LPUSH', chave, valor);
      await redis('LTRIM', chave, 0, maximo - 1);
    } else
      await local(() => {
        (memoria.listas[chave] ??= []).unshift(valor);
        memoria.listas[chave].length = Math.min(memoria.listas[chave].length, maximo);
      }, true);
  },
  async lrange(chave: string, inicio: number, fim: number): Promise<string[]> {
    if (bancoConfigurado()) return redis<string[]>('LRANGE', chave, inicio, fim);
    return local(() => (memoria.listas[chave] ?? []).slice(inicio, fim + 1));
  },
};
