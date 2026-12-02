<?php

require_once __DIR__ . '/../config/conexion.php';

class DashboardDAO {
    private $conexion;

    public function __construct() {
        $this->conexion = Conexion::conectar();
    }

    // Obtiene el resumen de la tienda
    public function obtenerResumen() {
        $sql = "SELECT
                (SELECT COUNT(*) FROM producto
                 WHERE activo = TRUE) AS total_productos,

                (SELECT COALESCE(SUM(stock), 0) FROM producto
                 WHERE activo = TRUE) AS total_unidades,

                (SELECT COUNT(*) FROM cliente) AS total_clientes,

                (SELECT COUNT(*) FROM pedido) AS total_pedidos,

                (SELECT COALESCE(SUM(cantidad * precio_unitario), 0)
                 FROM contener) AS total_ventas";

        $stmt = $this->conexion->prepare($sql);
        $stmt->execute();

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    // Consulta los productos con pocas unidades
    public function obtenerStockBajo() {
        $sql = "SELECT id_producto, nombre, stock,
                       stock_minimo, imagen_url
                FROM producto
                WHERE activo = TRUE
                AND stock <= stock_minimo
                ORDER BY stock ASC";

        $stmt = $this->conexion->prepare($sql);
        $stmt->execute();

        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
}