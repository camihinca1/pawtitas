<?php

require_once __DIR__ . '/../config/conexion.php';
require_once __DIR__ . '/../models/pedido.php';
require_once __DIR__ . '/../models/contener.php';

class PedidoDAO
{
    private $conexion;

    public function __construct()
    {
        $this->conexion = Conexion::conectar();
    }

    // Registra el pedido y sus productos
    public function crear($pedido)
    {
        $this->conexion->beginTransaction();

        try {
            // Registramos el pedido
            $sql = "INSERT INTO pedido (id_cliente)
                    VALUES (:id_cliente)
                    RETURNING id_pedido";

            $stmt = $this->conexion->prepare($sql);

            $stmt->execute([
                'id_cliente' => $pedido->id_cliente
            ]);

            $id = $stmt->fetchColumn();

            // Recorremos los productos de la compra
            foreach ($pedido->productos as $detalle) {

                // Consultamos el precio y stock actual
                $sql = "SELECT nombre, precio, stock
                        FROM producto
                        WHERE id_producto = :id
                        AND activo = TRUE
                        FOR UPDATE";

                $stmt = $this->conexion->prepare($sql);

                $stmt->execute([
                    'id' => $detalle->id_producto
                ]);

                $producto = $stmt->fetch(PDO::FETCH_ASSOC);

                // Verificamos que el producto este disponible
                if (!$producto) {
                    $this->conexion->rollBack();

                    return [
                        'error' => 'Producto no disponible'
                    ];
                }

                // Verificamos la cantidad disponible
                if ($producto['stock'] < $detalle->cantidad) {
                    $this->conexion->rollBack();

                    return [
                        'error' => 'Stock insuficiente para ' .
                            $producto['nombre']
                    ];
                }

                // Guardamos el detalle con el precio actual
                $sql = "INSERT INTO contener
                        (id_pedido, id_producto, cantidad, precio_unitario)
                        VALUES
                        (:id_pedido, :id_producto, :cantidad, :precio)";

                $stmt = $this->conexion->prepare($sql);

                $stmt->execute([
                    'id_pedido' => $id,
                    'id_producto' => $detalle->id_producto,
                    'cantidad' => $detalle->cantidad,
                    'precio' => $producto['precio']
                ]);

                // Descontamos las unidades compradas
                $sql = "UPDATE producto
                        SET stock = stock - :cantidad
                        WHERE id_producto = :id";

                $stmt = $this->conexion->prepare($sql);

                $stmt->execute([
                    'cantidad' => $detalle->cantidad,
                    'id' => $detalle->id_producto
                ]);
            }

            // Confirmamos todas las operaciones
            $this->conexion->commit();

            return [
                'mensaje' => 'Pedido registrado correctamente',
                'id_pedido' => $id
            ];
        } catch (PDOException $e) {
            $this->conexion->rollBack();
            throw $e;
        }
    }
    // Lista los pedidos registrados
    public function listar($idCliente = null)
    {
        $sql = "SELECT p.id_pedido, p.fecha_pedido, p.id_cliente,
                   u.nombre, u.apellido,
                   SUM(c.cantidad * c.precio_unitario) AS total
            FROM pedido p
            INNER JOIN usuario u ON p.id_cliente = u.id_usuario
            INNER JOIN contener c ON p.id_pedido = c.id_pedido";

        $parametros = [];

        // Si es cliente, mostramos solamente sus pedidos
        if ($idCliente !== null) {
            $sql .= " WHERE p.id_cliente = :id_cliente";
            $parametros['id_cliente'] = $idCliente;
        }

        $sql .= " GROUP BY p.id_pedido, p.fecha_pedido,
                       p.id_cliente, u.nombre, u.apellido
              ORDER BY p.fecha_pedido DESC";

        $stmt = $this->conexion->prepare($sql);
        $stmt->execute($parametros);

        $pedidos = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Agregamos los detalles de cada pedido
        foreach ($pedidos as &$pedido) {
            $pedido['productos'] = $this->obtenerDetalles(
                $pedido['id_pedido']
            );
        }

        return $pedidos;
    }

    // Obtiene los productos de un pedido
    private function obtenerDetalles($id)
    {
        $sql = "SELECT c.id_producto, p.nombre,
                   c.cantidad, c.precio_unitario,
                   c.cantidad * c.precio_unitario AS subtotal
            FROM contener c
            INNER JOIN producto p
            ON c.id_producto = p.id_producto
            WHERE c.id_pedido = :id
            ORDER BY c.id_producto";

        $stmt = $this->conexion->prepare($sql);
        $stmt->execute(['id' => $id]);

        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
}
