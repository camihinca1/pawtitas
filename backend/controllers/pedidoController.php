<?php

require_once __DIR__ . '/../dao/pedidoDAO.php';

class PedidoController
{
    private $pedidoDAO;

    public function __construct()
    {
        $this->pedidoDAO = new PedidoDAO();
    }

    // Registra la compra del cliente
    public function crear($idCliente, $datos)
    {

        // Verificamos que el carrito tenga productos
        if (
            empty($datos['productos']) ||
            !is_array($datos['productos'])
        ) {
            return ['error' => 'El carrito está vacío'];
        }

        $pedido = new Pedido();
        $pedido->id_cliente = $idCliente;

        $productosRegistrados = [];

        foreach ($datos['productos'] as $producto) {

            // Validamos el producto y la cantidad
            if (
                !isset($producto['id_producto'], $producto['cantidad']) ||
                filter_var($producto['id_producto'], FILTER_VALIDATE_INT) === false ||
                filter_var($producto['cantidad'], FILTER_VALIDATE_INT) === false ||
                $producto['id_producto'] <= 0 ||
                $producto['cantidad'] <= 0
            ) {
                return ['error' => 'Producto o cantidad no válida'];
            }

            $id = (int) $producto['id_producto'];

            // Evitamos productos repetidos
            if (in_array($id, $productosRegistrados)) {
                return ['error' => 'Hay productos repetidos'];
            }

            $productosRegistrados[] = $id;

            // Creamos el detalle del pedido
            $detalle = new Contener();
            $detalle->id_producto = $id;
            $detalle->cantidad = (int) $producto['cantidad'];

            $pedido->productos[] = $detalle;
        }

        // Ordenamos los productos antes de registrar
        usort($pedido->productos, function ($a, $b) {
            return $a->id_producto <=> $b->id_producto;
        });

        return $this->pedidoDAO->crear($pedido);
    }
    // Consulta los pedidos mediante el DAO
    public function listar($idCliente = null)
    {
        return $this->pedidoDAO->listar($idCliente);
    }
}
