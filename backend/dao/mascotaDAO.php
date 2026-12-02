<?php

require_once __DIR__ . '/../config/conexion.php';
require_once __DIR__ . '/../models/mascota.php';

class MascotaDAO
{
    private $conexion;

    public function __construct()
    {
        $this->conexion = Conexion::conectar();
    }

    // Obtiene los tipos de mascotas
    public function listar()
    {
        $sql = "SELECT * FROM mascota ORDER BY id_mascota";

        $stmt = $this->conexion->prepare($sql);
        $stmt->execute();

        return $stmt->fetchAll(PDO::FETCH_CLASS, Mascota::class);
    }
}
