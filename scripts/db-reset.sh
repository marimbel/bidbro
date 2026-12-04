#!/usr/bin/env bash
# Recreate the local test database: shim + all migrations (+ optional seed).
set -euo pipefail
PSQL="psql -h ${PGHOST:-/tmp/pg} -p ${PGPORT:-54329} -U ${PGUSER:-postgres} -v ON_ERROR_STOP=1 -q"
$PSQL -d postgres -c "drop database if exists bidbro" -c "create database bidbro"
$PSQL -d bidbro -f supabase/tests/supabase_shim.sql
for f in supabase/migrations/*.sql; do echo "-> $f"; $PSQL -d bidbro -f "$f"; done
if [[ "${1:-}" == "--seed" ]]; then $PSQL -d bidbro -f supabase/seed.sql; echo "-> seed applied"; fi
