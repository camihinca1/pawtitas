<?php

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/../controllers/productoController.php';
session_start();
// Responde en JSON y termina la ejecucion
function responder($datos, $codigo = 200)
{
    http_response_code($codigo);
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}
// Verifica los permisos del administrador
function verificarAdmin() {
    if (!isset($_SESSION['usuario'])) {
        responder(['error' => 'Debes iniciar sesión'], 401);
    }

    if ($_SESSION['usuario']['rol'] !== 'administrador') {
        responder(['error' => 'Acceso no autorizado'], 403);
    }
}

try {

    $controller = new ProductoController();

    // Obtenemos el metodo de la solicitud
    $metodo = $_SERVER['REQUEST_METHOD'];

    switch ($metodo) {

        case 'GET':
            // Consulta un producto especifico
            if (isset($_GET['id'])) {
                $id = (int) $_GET['id'];
                $producto = $controller->buscarPorId($id);

                if (!$producto) {
                    responder(['error' => 'Producto no encontrado'], 404);
                }

                responder($producto);
            }

            // Recibimos los filtros opcionales
            $categoria = isset($_GET['categoria'])
                ? (int) $_GET['categoria'] : null;

            $mascota = isset($_GET['mascota'])
                ? (int) $_GET['mascota'] : null;

            $busqueda = isset($_GET['busqueda'])
                ? trim($_GET['busqueda']) : null;

            // Consultamos los productos con los filtros
            responder($controller->listar(
                $categoria,
                $mascota,
                $busqueda
            ));
            break;

        case 'POST':
            verificarAdmin();
            // Recibimos los datos enviados en formato JSON
            $datos = json_decode(file_get_contents('php://input'), true);

            // Verificamos que los datos sean validos
            if (!is_array($datos)) {
                responder(['error' => 'Datos no validos'], 400);
            }

            // Enviamos los datos al controlador
            $resultado = $controller->crear($datos);

            // Si hay un error en las validaciones
            if (isset($resultado['error'])) {
                responder($resultado, 400);
            }

            // El producto se registro correctamente
            responder($resultado, 201);
            break;
        case 'PUT':
            verificarAdmin();
            // Verificamos que se envie el ID del producto
            if (!isset($_GET['id']) || (int) $_GET['id'] <= 0) {
                responder(['error' => 'ID no válido'], 400);
            }

            $id = (int) $_GET['id'];

            // Recibimos los nuevos datos del producto
            $datos = json_decode(file_get_contents('php://input'), true);

            if (!is_array($datos)) {
                responder(['error' => 'Datos no válidos'], 400);
            }

            // Enviamos los cambios al controlador
            $resultado = $controller->actualizar($id, $datos);

            // Verificamos si hubo algun error
            if (isset($resultado['error'])) {

                if ($resultado['error'] === 'Producto no encontrado') {
                    responder($resultado, 404);
                }

                responder($resultado, 400);
            }

            // El producto se actualizo correctamente
            responder($resultado);
            break;
        case 'DELETE':
            verificarAdmin();
            // Verificamos que se envie un ID valido
            if (!isset($_GET['id']) || (int) $_GET['id'] <= 0) {
                responder(['error' => 'ID no válido'], 400);
            }

            $id = (int) $_GET['id'];

            // Enviamos el ID al controlador
            $resultado = $controller->eliminar($id);

            if (isset($resultado['error'])) {
                responder($resultado, 404);
            }

            responder($resultado);
            break;
        default:
            responder(['error' => 'Metodo no permitido'], 405);
    }
} catch (PDOException $e) {

    // Controlamos los errores de la base de datos
    responder(['error' => 'Error en la base de datos'], 500);
}
