#!/usr/bin/env bash
# Dumps the database to ~/backups and keeps the last 7 days. Cron runs it daily: see DEPLOY.md.
set -euo pipefail
umask 077 # The dump holds emails: only this user may read it.

dir=${BACKUP_DIR:-$HOME/backups}
cd "$(dirname "$0")/.."
mkdir -p "$dir"

file="$dir/memex-$(TZ=IST-5:30 date +%F-%H%M).sql.gz"
# Written under another name first, so a failed dump never looks like a backup.
trap 'rm -f "$file.part"' EXIT
docker compose exec -T postgres pg_dump -U memex memex | gzip > "$file.part"
mv "$file.part" "$file"

# Only reached after a good dump, so old backups stay while new ones are failing.
find "$dir" -maxdepth 1 -name 'memex-*.sql.gz' -mtime +6 -delete
echo "$(date -u +%FT%TZ) saved $(basename "$file") ($(stat -c %s "$file") bytes)"
