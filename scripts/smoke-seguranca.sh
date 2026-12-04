#!/usr/bin/env bash
# Testes de fumaça de segurança: rodam contra qualquer URL (local, preview ou produção).
#   uso: scripts/smoke-seguranca.sh http://localhost:4321
# Só faz requisições sem sessão e sem efeitos colaterais (nenhum pedido ou produto é criado).
set -u
BASE="${1:-http://localhost:4321}"
BASE="${BASE%/}"
HOST="${BASE#*://}"
falhas=0

# $1 descrição, $2 status esperado, demais: argumentos do curl
checa() {
  local desc="$1" esperado="$2"; shift 2
  local obtido
  obtido=$(curl -s -o /dev/null -m 20 -w '%{http_code}' "$@") || obtido="erro"
  if [ "$obtido" = "$esperado" ]; then echo "ok    $desc ($obtido)"; else echo "FALHA $desc: esperado $esperado, veio $obtido"; falhas=$((falhas+1)); fi
}
# $1 descrição, $2 URL, $3 cabeçalho que deve existir
cabecalho() {
  if curl -s -D - -o /dev/null -m 20 "$2" | tr -d '\r' | grep -qi "^$3:"; then echo "ok    $1 ($3)"; else echo "FALHA $1: falta o cabeçalho $3"; falhas=$((falhas+1)); fi
}
JSON=(-H 'Content-Type: application/json' -H "Origin: $BASE" -d '{}')

echo "== Painel exige sessão (página: redireciona para o login) =="
for caminho in /admin /admin/pedidos /admin/produtos /admin/config /%61dmin /%61dmin/pedidos /ADMIN/pedidos //admin /admin/./pedidos /%2561dmin; do
  checa "GET $caminho" 302 --path-as-is "$BASE$caminho"
done

echo "== API do painel exige sessão =="
for caminho in /api/admin/produtos /api/admin/pedidos /api/admin/config /api/admin/upload /api/%61dmin/produtos; do
  checa "POST $caminho" 401 -X POST "${JSON[@]}" "$BASE$caminho"
done
checa "PATCH /api/admin/produtos" 401 -X PATCH "${JSON[@]}" "$BASE/api/admin/produtos"
checa "DELETE /api/admin/produtos" 401 -X DELETE "${JSON[@]}" "$BASE/api/admin/produtos"

echo "== Escritas só do próprio site =="
checa "POST sem Origin" 403 -X POST -H 'Content-Type: application/json' -d '{}' "$BASE/api/pedido"
checa "POST de outra origem" 403 -X POST -H 'Content-Type: application/json' -H 'Origin: https://site-malicioso.example' -d '{}' "$BASE/api/pedido"
checa "POST com text/plain" 400 -X POST -H 'Content-Type: text/plain' -H "Origin: $BASE" -d '{}' "$BASE/api/pedido"
checa "Login sem senha" 401 -X POST "${JSON[@]}" "$BASE/api/admin/login"

echo "== Cabeçalhos de segurança =="
for h in Content-Security-Policy X-Content-Type-Options X-Frame-Options Referrer-Policy Permissions-Policy Strict-Transport-Security Cross-Origin-Opener-Policy; do
  cabecalho "página inicial" "$BASE/" "$h"
done
cabecalho "redirecionamento do painel" "$BASE/admin" "Content-Security-Policy"
cabecalho "resposta 401 da API" "$BASE/api/admin/produtos" "X-Content-Type-Options"
cabecalho "painel não é guardado em cache" "$BASE/admin/login" "Cache-Control"

echo "== Não anuncia a tecnologia =="
if curl -s -D - -o /dev/null -m 20 "$BASE/" | tr -d '\r' | grep -qi '^x-powered-by:'; then echo "FALHA X-Powered-By presente"; falhas=$((falhas+1)); else echo "ok    sem X-Powered-By"; fi

echo
if [ "$falhas" -gt 0 ]; then echo "$falhas verificação(ões) falharam em $HOST"; exit 1; fi
echo "Todas as verificações passaram em $HOST"
