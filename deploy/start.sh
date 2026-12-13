#!/bin/sh
set -e
: "${ADMIN_PASSWORD:?Set ADMIN_PASSWORD in the hosting environment variables}"
export ADMIN_USERNAME="${ADMIN_USERNAME:-admin}"
export APP_ENV=production APP_DEBUG=false
export APP_KEY="${APP_KEY:-base64:$(head -c 32 /dev/urandom | base64)}"
export APP_URL="${RENDER_EXTERNAL_URL:-https://${RAILWAY_PUBLIC_DOMAIN:-localhost}}"
export DB_CONNECTION=sqlite DB_DATABASE=/var/www/app/storage/database.sqlite
export SESSION_DRIVER=file CACHE_STORE=file QUEUE_CONNECTION=sync LOG_CHANNEL=stderr
export AI_SERVICE_URL=http://127.0.0.1:8001
export AI_SERVICE_TOKEN="$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')"
export NOTIFY_MODE=dryrun AUTO_NOTIFY_ENABLED=false

touch "$DB_DATABASE"
php artisan migrate --force
php artisan tinker --execute='
$u = App\Models\User::firstWhere("username", getenv("ADMIN_USERNAME")) ?? new App\Models\User;
$u->forceFill(["name" => "Admin", "username" => getenv("ADMIN_USERNAME"), "email" => "admin@rasd.local", "password" => Illuminate\Support\Facades\Hash::make(getenv("ADMIN_PASSWORD"))])->save();
'
chown -R www-data:www-data storage bootstrap/cache

(cd /opt/rasd && exec /opt/venv/bin/uvicorn ai_service.app:app --host 127.0.0.1 --port 8001) &

rm -f /etc/apache2/mods-enabled/mpm_event.* /etc/apache2/mods-enabled/mpm_worker.*
sed -i "s/^Listen .*/Listen ${PORT:-80}/" /etc/apache2/ports.conf
sed -i "s/<VirtualHost \*:.*>/<VirtualHost *:${PORT:-80}>/" /etc/apache2/sites-available/000-default.conf
exec apache2-foreground
