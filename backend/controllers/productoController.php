<?php

require_once __DIR__ . '/../dao/productoDAO.php';

class ProductoController
{
    private $productoDAO;

    // Creamos el objeto DAO
    public function __construct()
    {
        $this->productoDAO = new ProductoDAO();
    }

    // Obtiene los productos activos con sus filtros
    public function listar($categoria = null, $mascota = null, $busqueda = null)
    {
        return $this->productoDAO->listar($categoria, $mascota, $busqueda);
    }

    // Obtiene un producto por su ID
    public function buscarPorId($id)
    {
        return $this->productoDAO->buscarPorId($id);
    }

    // Validamos los datos al crear o actualizar
    private function validar($datos)
    {
        // Verificamos los campos obligatorios
        if (
            empty($datos['nombre']) ||
            empty($datos['descripcion']) ||
            empty($datos['especificaciones']) ||
            empty($datos['id_categoria']) ||
            empty($datos['mascotas']) ||
            !isset($datos['precio'], $datos['stock'], $datos['stock_minimo'])
        ) {
            return 'Faltan datos obligatorios';
        }

        // Validamos el precio y las cantidades
        if (
            !is_numeric($datos['precio']) ||
            $datos['precio'] <= 0 ||
            filter_var($datos['stock'], FILTER_VALIDATE_INT) === false ||
            filter_var($datos['stock_minimo'], FILTER_VALIDATE_INT) === false ||
            $datos['stock'] < 0 ||
            $datos['stock_minimo'] < 0
        ) {
            return 'Precio o stock no válido';
        }

        // Verificamos que las mascotas sean un arreglo
        if (!is_array($datos['mascotas'])) {
            return 'Mascotas no válidas';
        }

        // Verificamos que sean perros o gatos
        foreach ($datos['mascotas'] as $mascota) {
            if (!in_array($mascota, [1, 2], true)) {
                return 'Mascota no válida';
            }
        }

        // Evitamos registrar mascotas repetidas
        if (count($datos['mascotas']) != count(array_unique($datos['mascotas']))) {
            return 'Hay mascotas repetidas';
        }

        // Validamos la URL si se ingreso una imagen
        $imagen = $datos['imagen_url'] ?? '';

        if (!is_string($imagen)) {
            return 'Imagen no válida';
        }

        $imagen = trim($imagen);

        if (
            $imagen !== '' &&
            $imagen !== 'predeterminada.png' &&
            (
                !filter_var($imagen, FILTER_VALIDATE_URL) ||
                !preg_match('/^https?:\/\//i', $imagen)
            )
        ) {
            return 'La URL de la imagen no es válida';
        }

        // Si no hay errores
        return null;
    }

    // Creamos un objeto Producto con los datos recibidos
    private function cargarProducto($datos)
    {
        $producto = new Producto();

        $producto->nombre = $datos['nombre'];
        $producto->descripcion = $datos['descripcion'];
        $producto->especificaciones = $datos['especificaciones'];
        $producto->precio = $datos['precio'];
        $producto->stock = (int) $datos['stock'];
        $producto->stock_minimo = (int) $datos['stock_minimo'];
        $producto->id_categoria = (int) $datos['id_categoria'];

        // Asignamos una imagen si no se ingreso ninguna
        $imagen = trim($datos['imagen_url'] ?? '');

        $producto->imagen_url = $imagen !== ''
            ? $imagen
            : 'predeterminada.png';

        // La fecha de vencimiento es opcional
        $producto->fecha_vencimiento = !empty($datos['fecha_vencimiento'])
            ? $datos['fecha_vencimiento']
            : null;

        return $producto;
    }

    // Registra un nuevo producto
    public function crear($datos)
    {
        // Validamos antes de registrar
        $error = $this->validar($datos);

        if ($error) {
            return ['error' => $error];
        }

        $producto = $this->cargarProducto($datos);

        // Guardamos el producto y sus mascotas
        $id = $this->productoDAO->crear($producto, $datos['mascotas']);

        return [
            'mensaje' => 'Producto registrado correctamente',
            'id_producto' => $id
        ];
    }

    // Actualiza un producto existente
    public function actualizar($id, $datos)
    {
        // Validamos antes de actualizar
        $error = $this->validar($datos);

        if ($error) {
            return ['error' => $error];
        }

        $producto = $this->cargarProducto($datos);

        // Enviamos los cambios al DAO
        $resultado = $this->productoDAO->actualizar(
            $id,
            $producto,
            $datos['mascotas']
        );

        if (!$resultado) {
            return ['error' => 'Producto no encontrado'];
        }

        return ['mensaje' => 'Producto actualizado correctamente'];
    }

    // Elimina o desactiva el producto seleccionado
    public function eliminar($id)
    {
        $resultado = $this->productoDAO->eliminar($id);

        if (!$resultado) {
            return ['error' => 'Producto no encontrado'];
        }

        // Eliminacion logica si tiene pedidos asociados
        if ($resultado === 'logica') {
            return [
                'mensaje' => 'Producto desactivado correctamente',
                'tipo' => 'logica'
            ];
        }

        // Eliminacion fisica si no tiene pedidos asociados
        return [
            'mensaje' => 'Producto eliminado correctamente',
            'tipo' => 'fisica'
        ];
    }
}