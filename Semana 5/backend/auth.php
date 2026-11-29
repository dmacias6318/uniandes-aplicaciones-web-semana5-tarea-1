<?php

require_once __DIR__ . "/cors.php";
require_once __DIR__ . "/sesion.php";

const LOGIN_INTENTOS_MAX = 5;
const LOGIN_VENTANA_SEG  = 60;

cors_headers();
header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/conexion.php";
bd_inicializar();
sesion_iniciar();

$accion = $_GET["action"] ?? "";
$metodo = $_SERVER["REQUEST_METHOD"] ?? "";

switch ($accion) {
    case "csrf":
        json_respuesta(200, ["requestToken" => csrf_token()]);
        break;

    case "login":
        login_procesar($metodo);
        break;

    case "me":
        if ($metodo !== "GET") {
            json_respuesta(405, ["error" => "method_not_allowed", "message" => "Método no permitido."]);
            break;
        }
        sesion_requerida();
        json_respuesta(200, ["username" => $_SESSION[USERNAME_KEY]]);
        break;

    case "logout":
        if ($metodo !== "POST") {
            json_respuesta(405, ["error" => "method_not_allowed", "message" => "Método no permitido."]);
            break;
        }
        csrf_validar();
        sesion_destruir();
        http_response_code(204);
        break;

    default:
        json_respuesta(404, ["error" => "not_found", "message" => "Acción no encontrada."]);
}

function login_procesar(string $metodo): void
{
    if ($metodo !== "POST") {
        json_respuesta(405, ["error" => "method_not_allowed", "message" => "Método no permitido."]);
        return;
    }

    $intentos = $_SESSION["login_intentos"] ?? [];
    $intentos = array_filter($intentos, fn($t) => $t > time() - LOGIN_VENTANA_SEG);
    if (count($intentos) >= LOGIN_INTENTOS_MAX) {
        header("Retry-After: " . LOGIN_VENTANA_SEG);
        json_respuesta(429, [
            "error" => "too_many_attempts",
            "message" => "Se excedió el límite de intentos. Espera antes de volver a intentar.",
            "retryAfterSeconds" => LOGIN_VENTANA_SEG
        ]);
        return;
    }

    csrf_validar();

    $datos = json_decode(file_get_contents("php://input") ?: "", true);
    $usuario  = is_array($datos) ? trim((string) ($datos["username"] ?? "")) : "";
    $clave    = is_array($datos) ? (string) ($datos["password"] ?? "") : "";

    if ($usuario === "" || $clave === "") {
        json_respuesta(400, [
            "error" => "invalid_request",
            "message" => "Usuario y contraseña son obligatorios."
        ]);
        return;
    }

    $conexion = conexion_abrir();
    if ($conexion === null) {
        json_respuesta(503, [
            "error" => "service_unavailable",
            "message" => "No se pudo conectar con la base de datos."
        ]);
        return;
    }

    $stmt = $conexion->prepare("SELECT usuario, clave FROM usuarios WHERE usuario = ?");
    $stmt->bind_param("s", $usuario);
    $stmt->execute();
    $resultado = $stmt->get_result();
    $fila = $resultado->fetch_assoc();
    $conexion->close();

    $intentos[] = time();
    $_SESSION["login_intentos"] = array_values($intentos);

    $clave_hash = $fila["clave"] ?? "";
    $valido = $fila !== null
        && is_string($clave_hash)
        && $clave_hash !== ""
        && password_verify($clave, $clave_hash);

    if (!$valido) {
        http_response_code(401);
        exit();
    }

    unset($_SESSION["login_intentos"]);
    $_SESSION[USERNAME_KEY] = (string) $fila["usuario"];
    sesion_regenerar();

    json_respuesta(200, [
        "username" => $fila["usuario"],
        "expiresInSeconds" => SESSION_MINUTES * 60
    ]);
}

function conexion_abrir(): ?mysqli
{
    require_once __DIR__ . "/conexion.php";
    $db = new Conexion();
    $conexion = $db->conectar();
    return $conexion instanceof mysqli ? $conexion : null;
}
