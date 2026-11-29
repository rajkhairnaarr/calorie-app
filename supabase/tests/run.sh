#!/usr/bin/env bash
# Migration + RLS tests on a throwaway Postgres. Removes only the container it starts.
set -euo pipefail
cd "$(dirname "$0")/.."
docker info >/dev/null 2>&1 || { echo "Docker is not running" >&2; exit 1; }

name="calorie-rls-$$-$RANDOM"
trap 'docker rm -f -v "$name" >/dev/null 2>&1 || true' EXIT
docker run -d --name "$name" -e POSTGRES_HOST_AUTH_METHOD=trust postgres:16-alpine >/dev/null

# TCP only: the image's init-time server listens on the socket, then restarts
for _ in $(seq 60); do docker exec "$name" pg_isready -q -h 127.0.0.1 && break; sleep 1; done

run() { echo "== $1"; docker exec -i "$name" psql -q -v ON_ERROR_STOP=1 -U postgres -o /dev/null < "$1"; }
run tests/stub_auth.sql
run migrations/001_init.sql
if [ -f seed.sql ]; then run seed.sql; run seed.sql; fi # re-seeding must work too
run tests/rls.sql
echo "PASS"
