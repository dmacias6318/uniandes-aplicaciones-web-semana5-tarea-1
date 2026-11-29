<?php

require_once __DIR__ . "/cors.php";
require_once __DIR__ . "/sesion.php";
require_once __DIR__ . "/cliente.php";

cors_headers();
header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/conexion.php";
bd_inicializar();
sesion_iniciar();
sesion_requerida();

$metodo = $_SERVER["REQUEST_METHOD"];
$datos = json_decode(file_get_contents("php://input") ?: "", true);

$cliente = new Cliente();
if (!$cliente->conectado()) {
    json_respuesta(503, [
        "error" => "service_unavailable",
        "message" => "No se pudo conectar con la base de datos."
    ]);
    exit();
}

switch ($metodo) {
    case "GET":
        $cliente->id = intval($_GET["id"] ?? 0);
        if ($cliente->id > 0) {
            $fila = $cliente->buscar();
            if ($fila === null) {
                json_respuesta(404, [
                    "error" => "not_found",
                    "message" => "El cliente no existe."
                ]);
                break;
            }
            json_respuesta(200, $fila);
        } else {
            $lista = $cliente->listar();
            json_respuesta(200, $lista ?? []);
        }
        break;

    case "POST":
        csrf_validar();
        $cliente->nombre   = validar_campo($datos, "nombre", 100);
        $cliente->apellido = validar_campo($datos, "apellido", 100);
        $cliente->correo   = validar_correo($datos);
        $cliente->telefono = validar_campo($datos, "telefono", 20);

        if ($cliente->nombre === null || $cliente->apellido === null ||
            $cliente->correo === null || $cliente->telefono === null) {
            json_respuesta(400, [
                "error" => "invalid_request",
                "message" => "Nombre, apellido, correo y teléfono son obligatorios (correo con formato válido)."
            ]);
            break;
        }

        if (!$cliente->insertar()) {
            json_respuesta(400, [
                "error" => "insert_failed",
                "message" => "No se pudo guardar el cliente."
            ]);
            break;
        }
        $cliente->id = $cliente->conexion_id();
        $fila = $cliente->buscar();
        json_respuesta(201, $fila ?? []);
        break;

    case "PUT":
        csrf_validar();
        $cliente->id = intval($_GET["id"] ?? 0);
        if ($cliente->id <= 0 || $cliente->buscar() === null) {
            json_respuesta(404, [
                "error" => "not_found",
                "message" => "El cliente no existe."
            ]);
            break;
        }
        $cliente->nombre   = validar_campo($datos, "nombre", 100);
        $cliente->apellido = validar_campo($datos, "apellido", 100);
        $cliente->correo   = validar_correo($datos);
        $cliente->telefono = validar_campo($datos, "telefono", 20);

        if ($cliente->nombre === null || $cliente->apellido === null ||
            $cliente->correo === null || $cliente->telefono === null) {
            json_respuesta(400, [
                "error" => "invalid_request",
                "message" => "Nombre, apellido, correo y teléfono son obligatorios (correo con formato válido)."
            ]);
            break;
        }
        if (!$cliente->actualizar()) {
            json_respuesta(400, [
                "error" => "update_failed",
                "message" => "No se pudo actualizar el cliente."
            ]);
            break;
        }
        json_respuesta(200, $cliente->buscar() ?? []);
        break;

    case "DELETE":
        csrf_validar();
        $cliente->id = intval($_GET["id"] ?? 0);
        if ($cliente->id <= 0 || $cliente->buscar() === null) {
            json_respuesta(404, [
                "error" => "not_found",
                "message" => "El cliente no existe."
            ]);
            break;
        }
        if (!$cliente->eliminar()) {
            json_respuesta(400, [
                "error" => "delete_failed",
                "message" => "No se pudo eliminar el cliente."
            ]);
            break;
        }
        http_response_code(204);
        break;

    default:
        json_respuesta(405, [
            "error" => "method_not_allowed",
            "message" => "Método no permitido."
        ]);
}

function validar_campo(?array $datos, string $campo, int $max): ?string
{
    $valor = $datos[$campo] ?? null;
    if (!is_string($valor)) return null;
    $valor = trim($valor);
    if ($valor === "" || mb_strlen($valor) > $max) return null;
    return $valor;
}

function validar_correo(?array $datos): ?string
{
    $correo = validar_campo($datos, "correo", 150);
    if ($correo === null) return null;
    return filter_var($correo, FILTER_VALIDATE_EMAIL) ? $correo : null;
}
