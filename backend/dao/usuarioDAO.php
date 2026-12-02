<?php

require_once __DIR__ . '/../config/conexion.php';
require_once __DIR__ . '/../models/usuario.php';
require_once __DIR__ . '/../models/cliente.php';
require_once __DIR__ . '/../models/administrador.php';

class UsuarioDAO
{
    private $conexion;

    public function __construct()
    {
        $this->conexion = Conexion::conectar();
    }

    // Busca un usuario por su correo
    public function buscarPorCorreo($correo)
    {
        $sql = "SELECT * FROM usuario
                WHERE correo = :correo";

        $stmt = $this->conexion->prepare($sql);
        $stmt->execute(['correo' => $correo]);

        $stmt->setFetchMode(PDO::FETCH_CLASS, Usuario::class);

        return $stmt->fetch();
    }

    // Registra un nuevo cliente
    public function registrarCliente($cliente)
    {
        $this->conexion->beginTransaction();

        try {
            // Guardamos los datos generales del usuario
            $sql = "INSERT INTO usuario
                    (nombre, apellido, correo, clave)
                    VALUES
                    (:nombre, :apellido, :correo, :clave)
                    RETURNING id_usuario";

            $stmt = $this->conexion->prepare($sql);

            $stmt->execute([
                'nombre' => $cliente->nombre,
                'apellido' => $cliente->apellido,
                'correo' => $cliente->correo,
                'clave' => password_hash(
                    $cliente->clave,
                    PASSWORD_BCRYPT
                )
            ]);

            $id = $stmt->fetchColumn();

            // Guardamos los datos propios del cliente
            $sql = "INSERT INTO cliente
                    (id_usuario, telefono, ciudad, via, numero)
                    VALUES
                    (:id_usuario, :telefono, :ciudad, :via, :numero)";

            $stmt = $this->conexion->prepare($sql);

            $stmt->execute([
                'id_usuario' => $id,
                'telefono' => $cliente->telefono,
                'ciudad' => $cliente->ciudad,
                'via' => $cliente->via,
                'numero' => $cliente->numero
            ]);

            $this->conexion->commit();

            return $id;
        } catch (PDOException $e) {
            $this->conexion->rollBack();
            throw $e;
        }
    }

    // Identifica el tipo de usuario
    public function obtenerRol($id)
    {
        $sql = "SELECT id_usuario FROM administrador
                WHERE id_usuario = :id";

        $stmt = $this->conexion->prepare($sql);
        $stmt->execute(['id' => $id]);

        if ($stmt->fetch()) {
            return 'administrador';
        }

        $sql = "SELECT id_usuario FROM cliente
                WHERE id_usuario = :id";

        $stmt = $this->conexion->prepare($sql);
        $stmt->execute(['id' => $id]);

        if ($stmt->fetch()) {
            return 'cliente';
        }

        return null;
    }
}
