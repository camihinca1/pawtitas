<?php

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/../controllers/usuarioController.php';

// Responde en JSON y termina la ejecucion
function responder($datos, $codigo = 200)
{
    http_response_code($codigo);
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

try {
    $controller = new UsuarioController();
    $metodo = $_SERVER['REQUEST_METHOD'];

    switch ($metodo) {
        case 'POST':
            // Recibimos los datos del cliente
            $datos = json_decode(
                file_get_contents('php://input'),
                true
            );

            if (!is_array($datos)) {
                responder(['error' => 'Datos no válidos'], 400);
            }

            // Verificamos el formato de los campos
            foreach ($datos as $valor) {
                if (!is_string($valor)) {
                    responder(['error' => 'Datos no válidos'], 400);
                }
            }

            $resultado = $controller->registrar($datos);

            if (isset($resultado['error'])) {
                responder($resultado, 400);
            }

            responder($resultado, 201);
            break;

        default:
            responder(['error' => 'Método no permitido'], 405);
    }
} catch (PDOException $e) {
    // Verificamos si el correo esta repetido
    if ($e->getCode() === '23505') {
        responder(['error' => 'El correo ya está registrado'], 409);
    }

    responder(['error' => 'Error en la base de datos'], 500);
}
