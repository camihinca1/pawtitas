FROM php:8.3-apache

# Instalamos el controlador de PostgreSQL
RUN apt-get update \
    && apt-get install -y libpq-dev \
    && docker-php-ext-install pdo_pgsql pgsql \
    && rm -rf /var/lib/apt/lists/*

# Configuramos Apache
RUN a2enmod rewrite \
    && printf '<Directory /var/www/html>\nAllowOverride All\n</Directory>\n' \
    > /etc/apache2/conf-available/pawtitas.conf \
    && a2enconf pawtitas

# Copiamos los archivos del proyecto
COPY . /var/www/html/

# Ocultamos los errores internos en producción
RUN echo "display_errors=Off" > /usr/local/etc/php/conf.d/production.ini

EXPOSE 80