# Clientes

Aplicación web para la gestión de clientes, desarrollada en Angular para la asignatura de Aplicaciones Web (Semana 5). Permite iniciar sesión y administrar clientes: listar, crear, editar y eliminar.

El frontend se comunica con un backend PHP y MySQL que corre en XAMPP. El backend exige sesión para todo el CRUD y protege las operaciones de escritura con token CSRF.

La interfaz usa Bootstrap 5, SweetAlert2 para confirmaciones y avisos, y un diseño responsivo que se adapta a teléfonos, tablets y escritorio.

## Requisitos

- Node.js 20 o superior
- XAMPP con Apache y MySQL corriendo
- La carpeta `backend` del proyecto debe estar publicada por Apache en la ruta `/sexto/semana 5/backend` (en Windows se puede crear un junction desde `C:\xampp\htdocs\sexto\semana 5` hacia la carpeta `backend` del repositorio)

## Base de datos

No hace falta crear nada a mano: el backend PHP crea automáticamente la base `sexto2` (nombre configurable con la variable `DB_NOMBRE`), las tablas `clientes` y `usuarios`, y el usuario de prueba la primera vez que recibe una petición — por ejemplo, al hacer el primer login. Solo se necesita MySQL corriendo (XAMPP) con el usuario root sin contraseña (o configurar las variables `DB_SERVIDOR`, `DB_USUARIO`, `DB_PASSWORD` y `DB_NOMBRE`).

Si se quiere revisar o forzar la inicialización, existe el script `backend/instalar.php`.

El usuario de prueba es `admin` con contraseña `admin123` (la clave se guarda con hash bcrypt, no en texto plano).

## Ejecutar el frontend

```
npm install
ng serve
```

Abrir http://localhost:4200/. La aplicación pide inicio de sesión al entrar; con las credenciales de arriba se accede a la lista de clientes.

## Cómo iniciar sesión

1. Abrir http://localhost:4200/ — si no hay sesión, la aplicación redirige a la pantalla de login
2. Escribir el usuario `admin` y la contraseña `admin123`
3. Presionar **Entrar** — la aplicación crea la base de datos, las tablas y el usuario en ese momento si es la primera vez que se usa
4. Al entrar se ve la lista de clientes; el botón **Cerrar sesión** está en la barra superior

Si la clave o el usuario no coinciden aparece el mensaje de credenciales inválidas; tras 5 intentos fallidos en un minuto, el botón se bloquea durante 60 segundos.

## Rutas de la aplicación

- `/login` — pantalla pública de inicio de sesión
- `/` — lista de clientes (requiere sesión)
- `/nuevo-cliente` — crear cliente (requiere sesión)
- `/editar-cliente/:id` — editar cliente (requiere sesión)

## Seguridad

El login usa una cookie de sesión con nombre propio, HttpOnly, Secure y SameSite=None. Al iniciar sesión se regenera el id de sesión y el token CSRF; todas las mutaciones envían el token en el encabezado `X-XSRF-TOKEN`. Hay límite de 5 intentos de login por minuto y la sesión expira a los 30 minutos de inactividad.

## Manejo de errores

El backend responde con códigos HTTP claros: 200/201/204 en operaciones exitosas, 400 para validación o CSRF inválido, 401 sin sesión o credenciales incorrectas, 404 registro inexistente, 429 demasiados intentos de login y 405 método no permitido. El frontend muestra un mensaje en español para cada caso: alerta en el login, avisos con SweetAlert en el CRUD y un banner con reintentar en la lista.

## Pruebas

Pruebas unitarias del frontend (servicio de autenticación, formulario de login y aplicación):

```
ng test
```

La colección de Postman con el flujo completo (login, CRUD y casos de error) está en `backend/tests/postman/clientes-php-auth-flow.postman_collection.json`.
