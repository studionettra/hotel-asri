#!/bin/bash
set -euo pipefail

# Pastikan PHP 8.3 & composer selalu ditemukan saat dijalankan lewat Cron
export PATH="/usr/local/php83/bin:/usr/local/bin:/usr/bin:/bin:$PATH"

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$APP_DIR"

LOCK_DIR="$APP_DIR/.deploy.lock"
if ! mkdir "$LOCK_DIR" 2>/dev/null; then
    echo "Deploy sedang berjalan di proses lain, lewati."
    exit 0
fi

MAINTENANCE_ACTIVE=0
cleanup() {
    if [ "$MAINTENANCE_ACTIVE" -eq 1 ] && [ -f "$APP_DIR/artisan" ] && [ -f "$APP_DIR/.env" ]; then
        php artisan up || true
    fi
    rmdir "$LOCK_DIR" 2>/dev/null || true
}
trap cleanup EXIT

git fetch origin production --quiet

LOCAL_REV="$(git rev-parse HEAD 2>/dev/null || echo 'none')"
REMOTE_REV="$(git rev-parse origin/production)"

if [ "$LOCAL_REV" = "$REMOTE_REV" ] && [ "${1:-}" != "--force" ]; then
    exit 0
fi

echo "[$(date '+%Y-%m-%d %H:%M:%S')] Memulai deploy $LOCAL_REV -> $REMOTE_REV"

mkdir -p \
    storage/app/public \
    storage/framework/cache/data \
    storage/framework/sessions \
    storage/framework/views \
    storage/logs \
    bootstrap/cache

if [ -f .env ] && [ -f artisan ] && [ -d vendor ]; then
    php artisan down --retry=60 || true
    MAINTENANCE_ACTIVE=1
fi

git reset --hard origin/production
rm -f public/hot
chmod +x deploy.sh
chmod -R 775 storage bootstrap/cache

COMPOSER_BIN="$(command -v composer || echo /usr/local/bin/composer)"
php -d memory_limit=512M "$COMPOSER_BIN" install --no-dev --optimize-autoloader --no-interaction

if [ -f .env ]; then
    php artisan migrate --force
    php artisan optimize:clear
    php artisan permission:cache-reset || true
    php artisan optimize
    php artisan up
    MAINTENANCE_ACTIVE=0
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] Deploy selesai!"
else
    echo "WARNING: .env belum ada di $APP_DIR. Buat .env lalu jalankan key:generate, migrate, dan optimize."
fi
