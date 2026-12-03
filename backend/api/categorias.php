<?php

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/../controllers/categoriaController.php';

// Responde en JSON y termina la ejecucion
function responder($datos, $codigo = 200)
{
    http_response_code($codigo);
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

try {
    $controller = new CategoriaController();
    $metodo = $_SERVER['REQUEST_METHOD'];

    switch ($metodo) {
        case 'GET':
            responder($controller->listar());
            break;

        default:
            responder(['error' => 'Método no permitido'], 405);
    }
} catch (PDOException $e) {
    error_log('Error PostgreSQL: ' . $e->getMessage());
    responder(['error' => 'Error en la base de datos'], 500);
}
