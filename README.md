# Servicio web de registro, inicio de sesión y usuarios

Evidencias GA7-220501096-AA5-EV01 (servicio web de registro e inicio de sesión) y GA8-220501096-AA1-EV01 (integración de módulos).
Aprendiz: Sergio Andrés Ruiz Sanabria · Programa: Análisis y Desarrollo de Software (SENA).

Servicio web (API REST) en Node.js que permite **registrar usuarios, iniciar sesión y consultar los usuarios registrados**.

- Al iniciar sesión con un usuario y una contraseña correctos, responde con un mensaje de autenticación satisfactoria y con un **token** (JWT) que identifica al usuario.
- El servicio de usuarios está **protegido**: solo responde si la petición trae ese token.
- Es el backend del front-end [`frontend_react_ADSO`](https://github.com/sergioruiz960227-create/frontend_react_ADSO).

## Qué se agregó en la segunda evidencia

La primera versión (etiqueta `aa5-ev01`) solo registraba usuarios e iniciaba sesión. Para integrarlo con el front-end se agregó:

- El token JWT en la respuesta del inicio de sesión.
- El servicio protegido `GET /api/usuarios`, que lista los usuarios sin exponer sus contraseñas.
- El middleware que verifica el token.
- Pruebas unitarias y una colección de Postman.

## Tecnologías

Node.js, Express, MySQL (XAMPP), mysql2, bcryptjs, jsonwebtoken y dotenv. Las pruebas usan el ejecutor de pruebas incluido en Node (`node:test`).

## Requisitos previos

- Node.js 20.19 o superior (o 22.12 o superior).
- MySQL encendido (se usa el de XAMPP).

## Instalación

1. Instalar las dependencias: `npm install`
2. Encender MySQL en XAMPP e importar en phpMyAdmin el archivo `.sql` de la carpeta `basededatos`.
3. Copiar `.env.example` como `.env` (los valores de la base de datos sirven para XAMPP).
4. Generar una clave secreta para firmar los tokens:

    ```bash
    node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
    ```

    y pegarla en el `.env` como valor de `JWT_SECRET`.

5. Arrancar el servicio: `npm start` (o `npm run dev` para que se reinicie al guardar cambios).

El servicio queda disponible en `http://localhost:3000`. Si falta `JWT_SECRET`, no arranca y avisa con un mensaje.

## Variables de entorno (`.env`)

| Variable      | Para qué sirve                                | Valor de ejemplo         |
| ------------- | --------------------------------------------- | ------------------------ |
| `PORT`        | Puerto del servicio                           | `3000`                   |
| `DB_HOST`     | Servidor de MySQL                             | `127.0.0.1`              |
| `DB_PORT`     | Puerto de MySQL                               | `3306`                   |
| `DB_USER`     | Usuario de MySQL                              | `root`                   |
| `DB_PASSWORD` | Contraseña de MySQL (vacía en XAMPP)          |                          |
| `DB_NAME`     | Nombre de la base de datos                    | `prueba_node_adso`       |
| `JWT_SECRET`  | Clave secreta con la que se firman los tokens | una clave larga y propia |
| `JWT_EXPIRES` | Duración del token                            | `8h`                     |

El archivo `.env` nunca se sube a GitHub (está en `.gitignore`); la plantilla `.env.example` sí.

## Base de datos

Base `prueba_node_adso`, con una tabla:

| Campo            | Tipo                | Descripción                            |
| ---------------- | ------------------- | -------------------------------------- |
| `id`             | INT, clave primaria | Código del usuario (autoincremental)   |
| `usuario`        | VARCHAR(50), único  | Nombre de usuario                      |
| `contrasena`     | VARCHAR(255)        | Contraseña cifrada con bcrypt          |
| `fecha_registro` | TIMESTAMP           | Fecha y hora del registro (automática) |

## Endpoints

| Método | Ruta            | Protegido | Descripción                                           |
| ------ | --------------- | --------- | ----------------------------------------------------- |
| POST   | `/api/register` | No        | Registra un usuario nuevo                             |
| POST   | `/api/login`    | No        | Valida el usuario y la contraseña, y entrega un token |
| GET    | `/api/usuarios` | Sí        | Lista los usuarios registrados                        |

### Registro e inicio de sesión

Ambos reciben un JSON con este formato:

```json
{ "usuario": "admin", "contrasena": "Clave123" }
```

Respuesta del inicio de sesión correcto (200):

```json
{
    "ok": true,
    "mensaje": "Autenticación satisfactoria",
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "usuario": { "id": 1, "usuario": "admin" }
}
```

### Consulta de usuarios

Se envía el token en el encabezado `Authorization`:

```
GET /api/usuarios
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

Respuesta correcta (200). Cada usuario trae solo su código, su nombre y su fecha de registro; **la contraseña nunca se envía, ni cifrada**:

```json
{
    "ok": true,
    "total": 2,
    "datos": [
        { "id": 1, "usuario": "admin", "fecha_registro": "2026-11-20T15:10:42.000Z" },
        { "id": 2, "usuario": "ana", "fecha_registro": "2026-11-21T09:03:17.000Z" }
    ]
}
```

### Respuestas

| Caso                                    | Código | Mensaje                                         |
| --------------------------------------- | ------ | ----------------------------------------------- |
| Registro correcto                       | 201    | Usuario registrado correctamente                |
| Usuario ya existente                    | 409    | El usuario ya existe                            |
| Datos incompletos                       | 400    | Usuario y contraseña son obligatorios           |
| Login correcto                          | 200    | Autenticación satisfactoria                     |
| Usuario o contraseña erróneos           | 401    | Error en la autenticación                       |
| Consulta sin token o con token alterado | 401    | Token inválido o ausente                        |
| Consulta con el token vencido           | 401    | La sesión ha expirado, inicie sesión nuevamente |
| Error del servidor                      | 500    | Error interno del servidor                      |

## Seguridad

- Las contraseñas se guardan cifradas con bcrypt, nunca en texto plano.
- Las consultas a la base de datos son preparadas (`?`), lo que evita la inyección SQL.
- El login da el mismo mensaje si falla el usuario o la contraseña, para no revelar si el usuario existe.
- Los tokens JWT se firman con `JWT_SECRET` y vencen según `JWT_EXPIRES` (8 horas por defecto).
- El servicio de usuarios pasa por el middleware `verificarToken` (`src/middlewares/auth.js`), que rechaza con 401 las peticiones sin token, con el token alterado o vencido.
- La consulta de usuarios pide a la base de datos solo `id`, `usuario` y `fecha_registro`. Hay una prueba unitaria que verifica que la consulta no incluye la contraseña.
- No se habilita CORS: el front-end se conecta a través del proxy de Vite (ver el README de `frontend_react_ADSO`).

## Estructura del proyecto

```
app.js                              Punto de entrada: arma y arranca el servidor
src/
  config/db.js                      Conexión a MySQL (pool de conexiones)
  controllers/authController.js     Registro e inicio de sesión (entrega el token)
  controllers/usuariosController.js Consulta de usuarios
  middlewares/auth.js               Verificación del token en las rutas protegidas
  routes/authRoutes.js              Rutas de registro e inicio de sesión
  routes/usuariosRoutes.js          Rutas de usuarios (protegidas)
test/                               Pruebas unitarias
postman/                            Colección de Postman con las pruebas del servicio
basededatos/                        Script SQL de la base de datos
.env.example                        Plantilla de configuración
```

## Pruebas unitarias

```bash
npm test
```

Son **17 pruebas** que no necesitan base de datos: el pool de MySQL se reemplaza por uno simulado.

| Archivo                           | Pruebas | Qué revisa                                                                                                                                                                             |
| --------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `test/middleware.test.js`         | 5       | Token ausente, con otro esquema, firmado con otra clave, vencido y válido                                                                                                              |
| `test/authController.test.js`     | 9       | Registro (datos vacíos, éxito con contraseña cifrada, usuario repetido, error) e inicio de sesión (datos vacíos, usuario inexistente, clave incorrecta, éxito con token válido, error) |
| `test/usuariosController.test.js` | 3       | Listado correcto, que la consulta no pida la contraseña y el error del servidor                                                                                                        |

## Pruebas con Postman

En `postman/` está la colección `prueba_node_ADSO.postman_collection.json`, con **10 peticiones y 26 verificaciones automáticas**: registro, inicio de sesión (guarda el token) y consulta de usuarios con y sin token, con token alterado y con un esquema distinto de Bearer.

1. En Postman, usar **Import** y elegir el archivo.
2. Encender MySQL y el servicio (`npm start`).
3. Ejecutar la colección completa con **Run collection**, en el orden en que está: la petición 04 guarda el token que usan las pruebas 08 y 09.

## Versionamiento

El proyecto se desarrolló con Git y se publicó en GitHub. Los commits siguen el estilo de mensajes convencionales (`feat:`, `test:`, `chore:`, `docs:`, `style:`). La etiqueta `aa5-ev01` marca el estado entregado en la primera evidencia.

## Alcance y limitaciones

- Solo se manejan usuario y contraseña; no hay roles ni permisos por rol.
- El token no se puede revocar: al cerrar sesión se elimina en el front-end, pero sigue siendo válido hasta que venza.
- No hay recuperación de contraseña ni renovación automática del token.
- El servicio de usuarios solo permite consultar; no edita ni elimina usuarios.