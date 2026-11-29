<?php

function bd_nombre(): string {
    return getenv("DB_NOMBRE") ?: "sexto2";
}

class Conexion {
    private $servidor;
    private $usuario;
    private $password;
    private $baseDatos;

    public function __construct() {
        $this->servidor = getenv("DB_SERVIDOR") ?: "localhost";
        $this->usuario  = getenv("DB_USUARIO")  ?: "root";
        $this->password = getenv("DB_PASSWORD") !== false ? (string) getenv("DB_PASSWORD") : "";
        $this->baseDatos = bd_nombre();
    }

    public function conectar(): ?mysqli {
        mysqli_report(MYSQLI_REPORT_OFF);
        $conexion = @new mysqli(
            $this->servidor,
            $this->usuario,
            $this->password,
            $this->baseDatos
        );
        if ($conexion->connect_error) {
            error_log("Error de conexión MySQL: " . $conexion->connect_error);
            return null;
        }
        $conexion->set_charset("utf8mb4");
        return $conexion;
    }
}

function bd_inicializar(): void
{
    $servidor = getenv("DB_SERVIDOR") ?: "localhost";
    $usuario  = getenv("DB_USUARIO")  ?: "root";
    $password = getenv("DB_PASSWORD") !== false ? (string) getenv("DB_PASSWORD") : "";
    $base     = bd_nombre();

    mysqli_report(MYSQLI_REPORT_OFF);
    $c = @new mysqli($servidor, $usuario, $password);
    if ($c->connect_error) {
        error_log("No se pudo inicializar la base: " . $c->connect_error);
        return;
    }

    $c->query("CREATE DATABASE IF NOT EXISTS `$base` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    $c->select_db($base);

    $c->query("CREATE TABLE IF NOT EXISTS clientes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nombre VARCHAR(100) NOT NULL,
        apellido VARCHAR(100) NOT NULL,
        cedula VARCHAR(20) NULL UNIQUE,
        telefono VARCHAR(20) NOT NULL,
        correo VARCHAR(150) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    $c->query("CREATE TABLE IF NOT EXISTS usuarios (
        id INT AUTO_INCREMENT PRIMARY KEY,
        usuario VARCHAR(50) NOT NULL UNIQUE,
        clave VARCHAR(255) NOT NULL,
        creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    $r = $c->query("SELECT COUNT(*) AS n FROM usuarios WHERE usuario = 'admin'");
    $n = (int) ($r ? $r->fetch_assoc()["n"] : 0);
    if ($n === 0) {
        $hash = password_hash("admin123", PASSWORD_BCRYPT);
        $stmt = $c->prepare("INSERT INTO usuarios (usuario, clave) VALUES ('admin', ?)");
        $stmt->bind_param("s", $hash);
        $stmt->execute();
    }

    $c->close();
}
