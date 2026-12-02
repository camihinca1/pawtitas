<?php

class Contener {
    public $id_pedido;
    public $id_producto;
    public $cantidad;
    public $precio_unitario;

    // Calcula el subtotal del producto
    public function calcularSubtotal() {
        return $this->cantidad * $this->precio_unitario;
    }
}
