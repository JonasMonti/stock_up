#!/usr/bin/env bash
# Backup consistente da base de dados StockUp (SQLite).
# Usa o comando `.backup` do sqlite3, seguro mesmo com WAL ativo (ao contrário de
# copiar o ficheiro à mão). Requer o sqlite3 CLI:  sudo apt install -y sqlite3
#
# Uso:    ./backup.sh [pasta-destino]
# Cron:   (backup diário às 02:00, guarda os últimos 30)
#   0 2 * * * /home/pi/stockup/server/scripts/backup.sh /home/pi/stockup-backups >> /home/pi/stockup-backup.log 2>&1
set -euo pipefail

DB="${STOCKUP_DB:-/home/pi/stockup/server/stockup.db}"
DEST="${1:-/home/pi/stockup-backups}"
KEEP=30

mkdir -p "$DEST"
STAMP="$(date +%Y%m%d-%H%M%S)"
OUT="$DEST/stockup-$STAMP.db"

sqlite3 "$DB" ".backup '$OUT'"
gzip -f "$OUT"

# Mantém apenas os últimos $KEEP backups.
ls -1t "$DEST"/stockup-*.db.gz 2>/dev/null | tail -n "+$((KEEP + 1))" | xargs -r rm -f

echo "Backup criado: $OUT.gz"
