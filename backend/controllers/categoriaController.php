<?php

require_once __DIR__ . '/../dao/categoriaDAO.php';

class CategoriaController
{
    private $categoriaDAO;

    public function __construct()
    {
        $this->categoriaDAO = new CategoriaDAO();
    }

    // Consulta las categorias mediante el DAO
    public function listar()
    {
        return $this->categoriaDAO->listar();
    }
}
