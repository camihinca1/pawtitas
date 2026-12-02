<?php

require_once __DIR__ . '/../config/conexion.php';
require_once __DIR__ . '/../models/producto.php';

class ProductoDAO
{

    private $conexion;

    // Obtenemos la conexion con la base de datos
    public function __construct()
    {
        $this->conexion = Conexion::conectar();
    }

    // Lista los productos activos aplicando los filtros
    public function listar($categoria = null, $mascota = null, $busqueda = null)
    {
        $sql = "SELECT p.* FROM producto p
            WHERE p.activo = TRUE";

        $parametros = [];

        // Filtro por categoria
        if (!empty($categoria)) {
            $sql .= " AND p.id_categoria = :categoria";
            $parametros['categoria'] = $categoria;
        }

        // Filtro por mascota
        if (!empty($mascota)) {
            $sql .= " AND EXISTS (
                    SELECT 1 FROM servir s
                    WHERE s.id_producto = p.id_producto
                    AND s.id_mascota = :mascota
                  )";

            $parametros['mascota'] = $mascota;
        }

        // Busqueda por nombre
        if (!empty($busqueda)) {
            $sql .= " AND p.nombre ILIKE :busqueda";
            $parametros['busqueda'] = '%' . $busqueda . '%';
        }

        $sql .= " ORDER BY p.id_producto";

        $stmt = $this->conexion->prepare($sql);
        $stmt->execute($parametros);
        $productos = $stmt->fetchAll(PDO::FETCH_CLASS, Producto::class);

        // Agregamos las mascotas de cada producto
        foreach ($productos as $producto) {
            $producto->mascotas = $this->obtenerMascotas(
                $producto->id_producto
            );
        }

        return $productos;
    }
    // Busca un producto activo por su ID
    public function buscarPorId($id)
    {
        $sql = "SELECT * FROM producto
            WHERE id_producto = :id AND activo = TRUE";

        $stmt = $this->conexion->prepare($sql);
        $stmt->execute(['id' => $id]);

        $stmt->setFetchMode(PDO::FETCH_CLASS, Producto::class);

        $producto = $stmt->fetch();

        // Agregamos las mascotas si el producto existe
        if ($producto) {
            $producto->mascotas = $this->obtenerMascotas($id);
        }

        return $producto;
    }
    // Registra un producto y sus mascotas
    public function crear($producto, $mascotas)
    {
        $this->conexion->beginTransaction();

        try {
            $sql = "INSERT INTO producto (
                    nombre,
                    descripcion,
                    especificaciones,
                    precio,
                    stock,
                    stock_minimo,
                    imagen_url,
                    fecha_vencimiento,
                    id_categoria
                ) VALUES (
                    :nombre,
                    :descripcion,
                    :especificaciones,
                    :precio,
                    :stock,
                    :stock_minimo,
                    :imagen_url,
                    :fecha_vencimiento,
                    :id_categoria
                ) RETURNING id_producto";

            $stmt = $this->conexion->prepare($sql);

            $stmt->execute([
                'nombre' => $producto->nombre,
                'descripcion' => $producto->descripcion,
                'especificaciones' => $producto->especificaciones,
                'precio' => $producto->precio,
                'stock' => $producto->stock,
                'stock_minimo' => $producto->stock_minimo,
                'imagen_url' => $producto->imagen_url,
                'fecha_vencimiento' => $producto->fecha_vencimiento,
                'id_categoria' => $producto->id_categoria
            ]);

            // Obtenemos el ID del producto registrado
            $id = $stmt->fetchColumn();

            // Registramos las mascotas asociadas
            $sql = "INSERT INTO servir (id_producto, id_mascota)
                VALUES (:id_producto, :id_mascota)";

            $stmt = $this->conexion->prepare($sql);

            foreach ($mascotas as $mascota) {
                $stmt->execute([
                    'id_producto' => $id,
                    'id_mascota' => $mascota
                ]);
            }

            // Guardamos todos los cambios
            $this->conexion->commit();

            return $id;
        } catch (PDOException $e) {

            // Deshacemos los cambios si ocurre un error
            $this->conexion->rollBack();
            throw $e;
        }
    }
    // Actualiza los datos de un producto
    public function actualizar($id, $producto, $mascotas)
    {

        $this->conexion->beginTransaction();

        try {

            $sql = "UPDATE producto SET
                nombre = :nombre,
                descripcion = :descripcion,
                especificaciones = :especificaciones,
                precio = :precio,
                stock = :stock,
                stock_minimo = :stock_minimo,
                imagen_url = :imagen_url,
                fecha_vencimiento = :fecha_vencimiento,
                id_categoria = :id_categoria
                WHERE id_producto = :id";

            $stmt = $this->conexion->prepare($sql);

            $stmt->execute([
                'nombre' => $producto->nombre,
                'descripcion' => $producto->descripcion,
                'especificaciones' => $producto->especificaciones,
                'precio' => $producto->precio,
                'stock' => $producto->stock,
                'stock_minimo' => $producto->stock_minimo,
                'imagen_url' => $producto->imagen_url,
                'fecha_vencimiento' => $producto->fecha_vencimiento,
                'id_categoria' => $producto->id_categoria,
                'id' => $id
            ]);

            // Verificamos que el producto exista
            if ($stmt->rowCount() == 0) {
                $this->conexion->rollBack();
                return false;
            }

            // Eliminamos las relaciones anteriores
            $sql = "DELETE FROM servir WHERE id_producto = :id";

            $stmt = $this->conexion->prepare($sql);
            $stmt->execute(['id' => $id]);

            // Registramos las mascotas seleccionadas
            $sql = "INSERT INTO servir (id_producto, id_mascota)
                VALUES (:id_producto, :id_mascota)";

            $stmt = $this->conexion->prepare($sql);

            foreach ($mascotas as $mascota) {
                $stmt->execute([
                    'id_producto' => $id,
                    'id_mascota' => $mascota
                ]);
            }

            // Guardamos todos los cambios
            $this->conexion->commit();

            return true;
        } catch (PDOException $e) {

            // Deshacemos los cambios si ocurre un error
            $this->conexion->rollBack();
            throw $e;
        }
    }
    // Elimina o desactiva un producto segun sus pedidos
    public function eliminar($id)
    {
        $this->conexion->beginTransaction();

        try {
            // Verificamos que el producto exista
            $sql = "SELECT id_producto FROM producto
                WHERE id_producto = :id FOR UPDATE";

            $stmt = $this->conexion->prepare($sql);
            $stmt->execute(['id' => $id]);

            if (!$stmt->fetch()) {
                $this->conexion->rollBack();
                return false;
            }

            // Verificamos si tiene pedidos asociados
            $sql = "SELECT COUNT(*) FROM contener
                WHERE id_producto = :id";

            $stmt = $this->conexion->prepare($sql);
            $stmt->execute(['id' => $id]);

            $pedidos = $stmt->fetchColumn();

            if ($pedidos > 0) {
                // Eliminacion logica
                $sql = "UPDATE producto SET activo = FALSE
                    WHERE id_producto = :id";

                $stmt = $this->conexion->prepare($sql);
                $stmt->execute(['id' => $id]);

                $resultado = 'logica';
            } else {
                // Eliminamos las relaciones con mascotas
                $sql = "DELETE FROM servir
                    WHERE id_producto = :id";

                $stmt = $this->conexion->prepare($sql);
                $stmt->execute(['id' => $id]);

                // Eliminacion fisica del producto
                $sql = "DELETE FROM producto
                    WHERE id_producto = :id";

                $stmt = $this->conexion->prepare($sql);
                $stmt->execute(['id' => $id]);

                $resultado = 'fisica';
            }

            $this->conexion->commit();
            return $resultado;
        } catch (PDOException $e) {
            $this->conexion->rollBack();
            throw $e;
        }
    }
    // Obtiene las mascotas asociadas al producto
    private function obtenerMascotas($id)
    {
        $sql = "SELECT id_mascota FROM servir
            WHERE id_producto = :id
            ORDER BY id_mascota";

        $stmt = $this->conexion->prepare($sql);
        $stmt->execute(['id' => $id]);

        return array_map('intval', $stmt->fetchAll(PDO::FETCH_COLUMN));
    }
}
