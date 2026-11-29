<?php

require_once __DIR__ . "/conexion.php";

bd_inicializar();

$base = bd_nombre();
$conexion = (new Conexion())->conectar();

if ($conexion === null) {
    echo "No se pudo conectar con MySQL.\n";
    exit(1);
}

$tablas = [];
$r = $conexion->query("SHOW TABLES");
while ($fila = $r->fetch_row()) {
    $tablas[] = $fila[0];
}
sort($tablas);

$usuarios = $conexion->query("SELECT usuario FROM usuarios")->fetch_all(MYSQLI_ASSOC);

echo "Base '$base' lista.\n";
echo "Tablas: " . implode(", ", $tablas) . "\n";
echo "Usuarios: " . implode(", ", array_column($usuarios, "usuario")) . "\n";
