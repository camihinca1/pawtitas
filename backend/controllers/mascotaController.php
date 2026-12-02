<?php

require_once __DIR__ . '/../dao/mascotaDAO.php';

class MascotaController {
    private $mascotaDAO;

    public function __construct() {
        $this->mascotaDAO = new MascotaDAO();
    }

    // Consulta las mascotas mediante el DAO
    public function listar() {
        return $this->mascotaDAO->listar();
    }
}