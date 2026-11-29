<?php

const SESSION_NAME = "__Host-clientes_sesion";
const SESSION_MINUTES = 30;
const CSRF_KEY = "csrf_token";
const USERNAME_KEY = "usuario";

function sesion_iniciar(): void
{
    ini_set("session.use_strict_mode", "1");
    ini_set("session.use_only_cookies", "1");
    ini_set("session.cookie_httponly", "1");

    session_name(SESSION_NAME);
    session_set_cookie_params([
        "lifetime" => 0,
        "path"     => "/",
        "domain"   => "",
        "secure"   => true,
        "httponly" => true,
        "samesite" => "None"
    ]);

    if (session_status() === PHP_SESSION_NONE) {
        session_start();
    }

    if (isset($_SESSION["ultima_actividad"]) &&
        (time() - (int) $_SESSION["ultima_actividad"]) > SESSION_MINUTES * 60) {
        sesion_destruir();
        session_start();
    }
    $_SESSION["ultima_actividad"] = time();
}

function sesion_regenerar(): void
{
    session_regenerate_id(true);
    unset($_SESSION[CSRF_KEY]);
    csrf_token();
}

function csrf_token(): string
{
    if (empty($_SESSION[CSRF_KEY])) {
        $_SESSION[CSRF_KEY] = bin2hex(random_bytes(32));
    }
    return (string) $_SESSION[CSRF_KEY];
}

function csrf_validar(): void
{
    $enviado = $_SERVER["HTTP_X_XSRF_TOKEN"] ?? "";
    $esperado = $_SESSION[CSRF_KEY] ?? "";
    if (!is_string($enviado) || $enviado === "" || !hash_equals($esperado, $enviado)) {
        json_respuesta(400, [
            "error" => "invalid_csrf_token",
            "message" => "Token CSRF inválido o ausente."
        ]);
        exit();
    }
}

function sesion_requerida(): void
{
    if (!isset($_SESSION[USERNAME_KEY])) {
        json_respuesta(401, [
            "error" => "unauthorized",
            "message" => "La sesión no existe o expiró."
        ]);
        exit();
    }
}

function sesion_destruir(): void
{
    $_SESSION = [];
    if (ini_get("session.use_cookies")) {
        $p = session_get_cookie_params();
        setcookie(session_name(), "", [
            "expires"  => time() - 42000,
            "path"     => $p["path"],
            "domain"   => $p["domain"] ?? "",
            "secure"   => $p["secure"] ?? true,
            "httponly" => $p["httponly"] ?? true,
            "samesite" => $p["samesite"] ?? "None"
        ]);
    }
    if (session_status() === PHP_SESSION_ACTIVE) {
        session_destroy();
    }
}

function json_respuesta(int $codigo, array $datos): void
{
    http_response_code($codigo);
    header("Content-Type: application/json; charset=UTF-8");
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
}
