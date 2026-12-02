<?php

require_once __DIR__ . '/../dao/usuarioDAO.php';

class UsuarioController
{
    private $usuarioDAO;

    public function __construct()
    {
        $this->usuarioDAO = new UsuarioDAO();
    }

    // Validamos los datos del cliente
    private function validarRegistro($datos)
    {
        if (
            empty($datos['nombre']) ||
            empty($datos['apellido']) ||
            empty($datos['correo']) ||
            empty($datos['clave']) ||
            empty($datos['telefono']) ||
            empty($datos['ciudad']) ||
            empty($datos['via']) ||
            empty($datos['numero'])
        ) {
            return 'Todos los campos son obligatorios';
        }

        // Verificamos que el correo sea valido
        if (!filter_var($datos['correo'], FILTER_VALIDATE_EMAIL)) {
            return 'Correo no válido';
        }

        // Validamos la longitud de la clave
        if (strlen($datos['clave']) < 8 || strlen($datos['clave']) > 72) {
            return 'La clave debe tener entre 8 y 72 bytes';
        }

        return null;
    }

    // Registra un nuevo cliente
    public function registrar($datos)
    {
        $error = $this->validarRegistro($datos);

        if ($error) {
            return ['error' => $error];
        }

        $correo = strtolower(trim($datos['correo']));

        // Verificamos que el correo no este registrado
        if ($this->usuarioDAO->buscarPorCorreo($correo)) {
            return ['error' => 'El correo ya está registrado'];
        }

        // Creamos el objeto Cliente
        $cliente = new Cliente();

        $cliente->nombre = trim($datos['nombre']);
        $cliente->apellido = trim($datos['apellido']);
        $cliente->correo = $correo;
        $cliente->clave = $datos['clave'];
        $cliente->telefono = trim($datos['telefono']);
        $cliente->ciudad = trim($datos['ciudad']);
        $cliente->via = trim($datos['via']);
        $cliente->numero = trim($datos['numero']);

        // Guardamos el cliente mediante el DAO
        $id = $this->usuarioDAO->registrarCliente($cliente);

        return [
            'mensaje' => 'Cliente registrado correctamente',
            'id_usuario' => $id
        ];
    }
    // Inicia sesion con el correo y la clave
    public function iniciarSesion($datos)
    {
        if (empty($datos['correo']) || empty($datos['clave'])) {
            return ['error' => 'Correo y clave obligatorios'];
        }

        $correo = strtolower(trim($datos['correo']));

        // Buscamos el usuario por su correo
        $usuario = $this->usuarioDAO->buscarPorCorreo($correo);

        // Verificamos las credenciales
        if (!$usuario || !password_verify($datos['clave'], $usuario->clave)) {
            return ['error' => 'Correo o clave incorrectos'];
        }

        // Identificamos el tipo de usuario
        $rol = $this->usuarioDAO->obtenerRol($usuario->id_usuario);

        if (!$rol) {
            return ['error' => 'Usuario sin rol asignado'];
        }

        // Guardamos los datos en la sesion
        session_regenerate_id(true);

        $_SESSION['usuario'] = [
            'id_usuario' => $usuario->id_usuario,
            'nombre' => $usuario->nombre,
            'apellido' => $usuario->apellido,
            'correo' => $usuario->correo,
            'rol' => $rol
        ];

        return [
            'mensaje' => 'Sesión iniciada correctamente',
            'usuario' => $_SESSION['usuario']
        ];
    }

    // Consulta si hay una sesion activa
    public function consultarSesion()
    {
        return [
            'autenticado' => isset($_SESSION['usuario']),
            'usuario' => $_SESSION['usuario'] ?? null
        ];
    }

    // Cierra la sesion del usuario
    public function cerrarSesion()
    {
        $_SESSION = [];
        session_destroy();

        return ['mensaje' => 'Sesión cerrada correctamente'];
    }
}
