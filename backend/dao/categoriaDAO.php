<?php

require_once __DIR__ . '/../config/conexion.php';
require_once __DIR__ . '/../models/categoria.php';

class CategoriaDAO
{
    private $conexion;

    public function __construct()
    {
        $this->conexion = Conexion::conectar();
    }

    // Obtiene todas las categorias
    public function listar()
    {
        $sql = "SELECT * FROM categoria ORDER BY nombre";

        $stmt = $this->conexion->prepare($sql);
        $stmt->execute();

        return $stmt->fetchAll(PDO::FETCH_CLASS, Categoria::class);
    }
}
