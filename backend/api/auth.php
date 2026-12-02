<?php

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/../controllers/usuarioController.php';

session_start();

// Responde en JSON y termina la ejecucion
function responder($datos, $codigo = 200) {
    http_response_code($codigo);
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

try {
    $controller = new UsuarioController();
    $metodo = $_SERVER['REQUEST_METHOD'];

    switch ($metodo) {
        case 'GET':
            // Consultamos la sesion actual
            responder($controller->consultarSesion());
            break;

        case 'POST':
            // Recibimos las credenciales
            $datos = json_decode(
                file_get_contents('php://input'), true
            );

            if (
                !is_array($datos) ||
                !isset($datos['correo'], $datos['clave']) ||
                !is_string($datos['correo']) ||
                !is_string($datos['clave'])
            ) {
                responder(['error' => 'Datos no válidos'], 400);
            }

            $resultado = $controller->iniciarSesion($datos);

            if (isset($resultado['error'])) {
                responder($resultado, 401);
            }

            responder($resultado);
            break;

        case 'DELETE':
            // Cerramos la sesion
            responder($controller->cerrarSesion());
            break;

        default:
            responder(['error' => 'Método no permitido'], 405);
    }

} catch (PDOException $e) {
    responder(['error' => 'Error en la base de datos'], 500);
}