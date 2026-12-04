import { ErroPermissao, ErroValidacao } from './catalogo';

export const json = (corpo: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(corpo), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra },
  });

/** Lê JSON com limite de tamanho (barra corpo gigante). */
export async function lerJson(request: Request, maxBytes = 20_000): Promise<any> {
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
