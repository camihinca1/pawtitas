<?php

require_once __DIR__ . '/../dao/dashboardDAO.php';

class DashboardController {
    private $dashboardDAO;

    public function __construct() {
        $this->dashboardDAO = new DashboardDAO();
    }

    // Reune la informacion del dashboard
    public function consultar() {
        $resumen = $this->dashboardDAO->obtenerResumen();
        $alertas = $this->dashboardDAO->obtenerStockBajo();

        return [
            'resumen' => $resumen,
            'total_alertas' => count($alertas),
            'alertas' => $alertas
        ];
    }
}