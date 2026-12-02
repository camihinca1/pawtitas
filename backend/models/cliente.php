<?php

require_once __DIR__ . '/usuario.php';

// Cliente hereda los atributos de Usuario
class Cliente extends Usuario {
    public $telefono;
    public $ciudad;
    public $via;
    public $numero;
}
