<?php

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/../controllers/pedidoController.php';

session_start();

// Responde en JSON y termina la ejecucion
function responder($datos, $codigo = 200)
{
    http_response_code($codigo);
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

// Verifica que el usuario sea un cliente
function verificarCliente()
{
    if (!isset($_SESSION['usuario'])) {
        responder(['error' => 'Debes iniciar sesión'], 401);
    }

    if ($_SESSION['usuario']['rol'] !== 'cliente') {
        responder(['error' => 'Acceso no autorizado'], 403);
    }
}

try {
    $controller = new PedidoController();
    $metodo = $_SERVER['REQUEST_METHOD'];

    switch ($metodo) {
        case 'GET':
            // Verificamos que haya una sesion activa
            if (!isset($_SESSION['usuario'])) {
                responder(['error' => 'Debes iniciar sesión'], 401);
            }

            $usuario = $_SESSION['usuario'];

            // El administrador puede consultar todos los pedidos
            if ($usuario['rol'] === 'administrador') {
                responder($controller->listar());
            }

            // El cliente solamente puede consultar sus pedidos
            if ($usuario['rol'] === 'cliente') {
                responder($controller->listar(
                    $usuario['id_usuario']
                ));
            }

            responder(['error' => 'Acceso no autorizado'], 403);
            break;
        case 'POST':
            verificarCliente();

            // Recibimos los productos del carrito
            $datos = json_decode(
                file_get_contents('php://input'),
                true
            );

            if (!is_array($datos)) {
                responder(['error' => 'Datos no válidos'], 400);
            }

            // Obtenemos el cliente desde la sesion
            $idCliente = $_SESSION['usuario']['id_usuario'];

            $resultado = $controller->crear($idCliente, $datos);

            if (isset($resultado['error'])) {
                responder($resultado, 400);
            }

            responder($resultado, 201);
            break;

        default:
            responder(['error' => 'Método no permitido'], 405);
    }
} catch (PDOException $e) {
    responder(['error' => 'Error en la base de datos'], 500);
}
