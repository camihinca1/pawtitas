<?php

class Conexion
{
    public static function conectar()
    {
        // Verificamos si estamos en producción
        if (getenv('DB_HOST') !== false) {

            $host = getenv('DB_HOST');
            $puerto = getenv('DB_PORT');
            $baseDatos = getenv('DB_NAME');
            $usuario = getenv('DB_USER');
            $clave = getenv('DB_PASSWORD');

            $ssl = 'require';
        } else {

            // Cargamos la configuración local
            $ruta = __DIR__ . '/../../.env';

            $config = parse_ini_file($ruta, false, INI_SCANNER_RAW);

            if ($config === false) {
                throw new RuntimeException(
                    'No se pudo cargar la configuración'
                );
            }

            $host = $config['DB_HOST'];
            $puerto = $config['DB_PORT'];
            $baseDatos = $config['DB_NAME'];
            $usuario = $config['DB_USER'];
            $clave = $config['DB_PASSWORD'];

            $ssl = 'prefer';
        }

        // Establecemos la conexión con PostgreSQL
        $dsn = "pgsql:host=$host;port=$puerto;dbname=$baseDatos;sslmode=$ssl";

        $pdo = new PDO($dsn, $usuario, $clave);

        $pdo->setAttribute(
            PDO::ATTR_ERRMODE,
            PDO::ERRMODE_EXCEPTION
        );

        return $pdo;
    }
}
