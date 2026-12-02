<?php

class Producto {

    // Atributos del producto
    public $id_producto;
    public $nombre;
    public $descripcion;
    public $especificaciones;
    public $precio;
    public $stock;
    public $stock_minimo;
    public $imagen_url;
    public $fecha_vencimiento;
    public $activo;
    public $fecha_registro;
    public $id_categoria;
    public $mascotas = [];

    // Verifica si el producto tiene pocas unidades
    public function stockBajo() {
        return $this->stock <= $this->stock_minimo;
    }
}