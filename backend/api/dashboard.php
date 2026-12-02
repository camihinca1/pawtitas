<?php

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/../controllers/dashboardController.php';

session_start();

// Responde en JSON y termina la ejecucion
function responder($datos, $codigo = 200)
{
    http_response_code($codigo);
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

// Verifica los permisos del administrador
function verificarAdmin()
{
    if (!isset($_SESSION['usuario'])) {
        responder(['error' => 'Debes iniciar sesión'], 401);
    }

    if ($_SESSION['usuario']['rol'] !== 'administrador') {
        responder(['error' => 'Acceso no autorizado'], 403);
    }
}

try {
    verificarAdmin();

    $controller = new DashboardController();
    $metodo = $_SERVER['REQUEST_METHOD'];

    switch ($metodo) {
        case 'GET':
            responder($controller->consultar());
            break;

        default:
            responder(['error' => 'Método no permitido'], 405);
    }
} catch (PDOException $e) {
    responder(['error' => 'Error en la base de datos'], 500);
}
