#!/bin/bash
# Idempotent: creates schema and loads seed data ONLY if the products table is missing.
# Needs: DB_HOST DB_USER DB_PASSWORD DB_NAME (DB_PORT optional) and the mysql client.
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
export MYSQL_PWD="${DB_PASSWORD}"
M=(mysql -h "${DB_HOST}" -P "${DB_PORT:-3306}" -u "${DB_USER}")

n=$("${M[@]}" -N -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='${DB_NAME}' AND table_name='products'")
if [ "$n" -eq 0 ]; then
  echo "Fresh database: creating schema and loading seed data"
  "${M[@]}" < "$DIR/schema.sql"
  "${M[@]}" < "$DIR/seed.sql"
else
  echo "Schema already present - skipping seed"
fi
