import { ErroPermissao, ErroValidacao } from './catalogo';

export const json = (corpo: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(corpo), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra },
  });

/** Recusa corpo declarado maior que o limite antes de ler (barra upload/JSON gigante). */
export function limitarCorpo(request: Request, maxBytes: number) {
  const declarado = Number(request.headers.get('content-length'));
  if (Number.isFinite(declarado) && declarado > maxBytes) throw new ErroValidacao('Requisição grande demais.');
}

/** Lê JSON com limite de tamanho (barra corpo gigante). Exige Content-Type JSON (uma barreira a mais contra CSRF). */
export async function lerJson(request: Request, maxBytes = 20_000): Promise<any> {
  if (!(request.headers.get('content-type') ?? '').toLowerCase().startsWith('application/json'))
    throw new ErroValidacao('Requisição inválida.');
  limitarCorpo(request, maxBytes);
  const texto = await request.text();
  if (texto.length > maxBytes) throw new ErroValidacao('Requisição grande demais.');
  try {
    return JSON.parse(texto);
  } catch {
    throw new ErroValidacao('Requisição inválida.');
  }
}

export function tratarErro(e: unknown) {
  if (e instanceof ErroValidacao) return json({ erro: e.message }, 400);
  if (e instanceof ErroPermissao) return json({ erro: e.message, codigo: e.codigo }, 403);
  console.error(e);
  return json({ erro: 'Algo deu errado. Tente de novo em instantes.' }, 500);
}

/** Defesa em profundidade: cada rota do painel confere a sessão, mesmo que o middleware falhe. */
export const negarSeNaoAdmin = (locals: { admin?: boolean }) =>
  locals.admin ? null : json({ erro: 'Sessão expirada. Entre de novo.' }, 401);

/** JSON seguro para embutir em <script type="application/json">: `</script>` e `<!--` não fecham a tag. */
export const jsonParaScript = (valor: unknown) =>
  JSON.stringify(valor).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
