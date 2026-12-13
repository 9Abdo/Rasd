FROM node:22-alpine AS web
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
ENV VITE_API_URL=""
RUN npm run build

FROM composer:2 AS vendor
WORKDIR /app
COPY laravel-backend/ ./
RUN mkdir -p bootstrap/cache storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs \
 && composer install --no-dev --prefer-dist --no-interaction --optimize-autoloader --ignore-platform-reqs

FROM php:8.3-apache
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-venv libgomp1 && rm -rf /var/lib/apt/lists/*
COPY ai_service/requirements.txt /tmp/requirements.txt
RUN python3 -m venv /opt/venv && /opt/venv/bin/pip install --no-cache-dir -r /tmp/requirements.txt
RUN a2enmod rewrite \
 && sed -ri 's!/var/www/html!/var/www/app/public!g' /etc/apache2/sites-available/000-default.conf \
 && printf '<Directory /var/www/app/public>\nAllowOverride All\nRequire all granted\n</Directory>\nStartServers 2\nMinSpareServers 1\nMaxSpareServers 3\nMaxRequestWorkers 8\n' > /etc/apache2/conf-available/zz-app.conf \
 && a2enconf zz-app \
 && printf 'upload_max_filesize=16M\npost_max_size=20M\nmemory_limit=256M\nmax_execution_time=180\n' > /usr/local/etc/php/conf.d/app.ini
WORKDIR /var/www/app
COPY --from=vendor /app ./
COPY --from=web /app/dist/ ./public/
COPY deploy/htaccess ./public/.htaccess
COPY ai/ /opt/rasd/ai/
COPY ai_service/ /opt/rasd/ai_service/
COPY data/sample_upload.csv /opt/rasd/data/sample_upload.csv
COPY deploy/start.sh /start.sh
RUN sed -i 's/\r$//' /start.sh
CMD ["sh", "/start.sh"]
