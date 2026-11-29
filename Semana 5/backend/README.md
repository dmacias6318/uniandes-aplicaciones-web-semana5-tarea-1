# Backend PHP — Gestión de clientes

Backend en PHP y MySQL para la aplicación de clientes (Angular). Expone la autenticación con sesión por cookie y el CRUD de clientes en JSON.

## Requisitos

- XAMPP con Apache y MySQL corriendo
- La carpeta del backend publicada por Apache en la ruta `/sexto/semana 5/backend` (el frontend usa esa URL; en Windows se puede crear un junction desde `C:\xampp\htdocs\sexto\semana 5` hacia esta carpeta)

## Base de datos

No hay que crear nada a mano. En cada petición el backend verifica y crea lo que falte:

- Base `sexto2` (nombre por defecto)
- Tablas `clientes` y `usuarios`
- Usuario de prueba `admin` con contraseña `admin123` (hash bcrypt)

Todo se genera la primera vez que la aplicación hace una petición, por ejemplo al abrir el login.

La conexión usa por defecto `localhost`, usuario `root` sin contraseña. Se puede sobrescribir con variables de entorno:

- `DB_SERVIDOR`
- `DB_USUARIO`
- `DB_PASSWORD`
- `DB_NOMBRE`

El script `instalar.php` muestra el estado de la base (tablas y usuarios) y fuerza la inicialización.

## Endpoints

Base: `http://localhost/sexto/semana%205/backend`

### Autenticación (`auth.php`)

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `auth.php?action=csrf` | Devuelve `{ "requestToken": "..." }` para el encabezado `X-XSRF-TOKEN` |
| POST | `auth.php?action=login` | Recibe `{ "username", "password" }`; responde `{ "username", "expiresInSeconds": 1800 }` |
| GET | `auth.php?action=me` | Devuelve `{ "username" }` si hay sesión |
| POST | `auth.php?action=logout` | Cierra la sesión (204) |

### Clientes (`api.php`)

Todas requieren sesión; las mutaciones validan `X-XSRF-TOKEN`.

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `api.php` | Lista de clientes ordenada por id |
| GET | `api.php?id={id}` | Un cliente |
| POST | `api.php` | Crea un cliente (201) |
| PUT | `api.php?id={id}` | Actualiza un cliente (200) |
| DELETE | `api.php?id={id}` | Elimina un cliente (204) |

Campos del cliente: `nombre`, `apellido`, `correo` y `telefono` obligatorios; `cedula` opcional.

## Seguridad

- Cookie de sesión con nombre propio `__Host-clientes_sesion`: HttpOnly, Secure, SameSite=None y Path=/
- El id de sesión se regenera al iniciar sesión y el token CSRF se renueva con el cambio de identidad
- Las mutaciones exigen el encabezado `X-XSRF-TOKEN`; si falta o es inválido responden 400
- Límite de 5 intentos de login por minuto (429 con `Retry-After: 60`)
- La sesión expira a los 30 minutos de inactividad

## Códigos de error

200/201/204 éxito, 400 validación o CSRF inválido, 401 sin sesión o credenciales incorrectas, 404 registro inexistente, 405 método no permitido, 429 demasiados intentos de login y 503 sin conexión a la base.

## Pruebas

La colección de Postman con el flujo completo (login, CRUD y casos de error) está en `tests/postman/clientes-php-auth-flow.postman_collection.json`.
