# رَصْد — Laravel API

The Laravel application is the public API and persistence layer. It forwards model and file-analysis requests to the separately deployed Python inference service.

## Local setup

1. Copy `.env.example` to `.env`, set a unique `APP_KEY` with `php artisan key:generate`, and configure a local MySQL database or SQLite.
2. Set `AI_SERVICE_URL` to the Python service root URL and set `AI_SERVICE_TOKEN` to the same secret used by that service.
3. Run `composer install`, `php artisan migrate`, then `php artisan serve --port=8000`.
4. Configure the frontend's `VITE_API_URL` as `http://127.0.0.1:8000` during local development.

The Python service can be built from the repository root with:

```powershell
docker build -f ai_service/Dockerfile -t rasd-ai .
docker run --rm -p 8001:8000 -e AI_SERVICE_TOKEN=<same-secret> rasd-ai
```

Set `AI_SERVICE_URL=http://127.0.0.1:8001` for local development. Do not commit either service token or a production `.env`.

## API

Laravel exposes the existing `/api/*` contracts used by the frontend. Uploaded spreadsheets are limited to 15 MB. Analysis results, customers, campaigns, messages, and unsubscribe addresses are stored in the configured database. Notification delivery defaults to `NOTIFY_MODE=dryrun`; live SMS/WhatsApp requires provider configuration. Live email campaigns use the authenticated SMTP settings page. SMTP passwords are encrypted at rest using Laravel `APP_KEY`; keep that key backed up and secret, because rotating it makes saved SMTP credentials unreadable. Automatic post-analysis campaigns are disabled unless `AUTO_NOTIFY_ENABLED=true`.

## Deployment

- Provision MySQL and configure the `DB_*` values and `APP_URL`.
- Deploy Laravel with PHP 8.2+ and point the site's document root to `laravel-backend/public`. Set `APP_ENV=production`, `APP_DEBUG=false`, generate `APP_KEY`, run migrations, and ensure `storage` and `bootstrap/cache` are writable.
- Host the Python service on a separate service that supports a persistent Python/Docker process; Hostinger shared PHP hosting is not assumed to run it. Set `AI_SERVICE_URL` to its HTTPS URL and keep `AI_SERVICE_TOKEN` private.
- Build the frontend with its production `VITE_API_URL` pointing to the Laravel API. Set `CORS_ALLOWED_ORIGINS` to the exact frontend origin.
- Keep notification mode in dry-run until provider credentials, consent flows, and delivery have been verified.

**Before a public production launch:** the API currently has no user authentication or authorization. Add an authentication flow and protect customer, analysis, campaign, and unsubscribe-management routes before exposing it to untrusted users. The Laravel shared-hosting and Python-provider configuration also needs to be confirmed on the actual hosting account.
