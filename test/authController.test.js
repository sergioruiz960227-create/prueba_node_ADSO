// Pruebas unitarias del controlador de autenticación (registro e inicio de sesión)
const { describe, it, mock } = require('node:test');
const assert = require('node:assert');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'clave_de_pruebas';

// Se reemplaza el pool de MySQL por uno simulado, para probar sin base de datos.
// Cada prueba define qué responde la consulta asignando una función a "consulta".
let consulta = async () => [[]];
const rutaDb = require.resolve('../src/config/db');
require.cache[rutaDb] = {
    id: rutaDb,
    filename: rutaDb,
    loaded: true,
    exports: { pool: { query: (...argumentos) => consulta(...argumentos) } }
};

const { registrar, iniciarSesion } = require('../src/controllers/authController');

// Respuesta simulada que guarda el código y el cuerpo que envía el controlador
function crearRespuesta() {
    return {
        codigo: null,
        cuerpo: null,
        status(codigo) {
            this.codigo = codigo;
            return this;
        },
        json(cuerpo) {
            this.cuerpo = cuerpo;
            return this;
        }
    };
}

// Evita que los mensajes de error esperados ensucien la salida de las pruebas
function silenciarErrores() {
    mock.method(console, 'error', () => {});
}

describe('registrar', () => {
    it('responde 400 si faltan el usuario o la contraseña, sin consultar la base de datos', async () => {
        let consultas = 0;
        consulta = async () => {
            consultas++;
            return [{}];
        };
        const res = crearRespuesta();
        await registrar({ body: { usuario: '  ', contrasena: 'Clave123' } }, res);
        assert.strictEqual(res.codigo, 400);
        assert.strictEqual(res.cuerpo.mensaje, 'Usuario y contraseña son obligatorios');
        assert.strictEqual(consultas, 0);
    });

    it('responde 201 y guarda la contraseña cifrada, nunca en texto plano', async () => {
        let valores;
        consulta = async (sql, parametros) => {
            valores = parametros;
            return [{}];
        };
        const res = crearRespuesta();
        await registrar({ body: { usuario: ' sergio ', contrasena: 'Clave123' } }, res);
        assert.strictEqual(res.codigo, 201);
        assert.strictEqual(res.cuerpo.mensaje, 'Usuario registrado correctamente');
        assert.strictEqual(valores[0], 'sergio');
        assert.notStrictEqual(valores[1], 'Clave123');
        assert.ok(await bcrypt.compare('Clave123', valores[1]));
    });

    it('responde 409 si el usuario ya existe', async () => {
        consulta = async () => {
            const error = new Error('duplicado');
            error.code = 'ER_DUP_ENTRY';
            throw error;
        };
        const res = crearRespuesta();
        await registrar({ body: { usuario: 'sergio', contrasena: 'Clave123' } }, res);
        assert.strictEqual(res.codigo, 409);
        assert.strictEqual(res.cuerpo.mensaje, 'El usuario ya existe');
    });

    it('responde 500 si la base de datos falla', async () => {
        silenciarErrores();
        consulta = async () => {
            throw new Error('fallo de conexión');
        };
        const res = crearRespuesta();
        await registrar({ body: { usuario: 'sergio', contrasena: 'Clave123' } }, res);
        assert.strictEqual(res.codigo, 500);
        mock.restoreAll();
    });
});

describe('iniciarSesion', () => {
    const hash = bcrypt.hashSync('Clave123', 4);

    it('responde 400 si faltan datos', async () => {
        const res = crearRespuesta();
        await iniciarSesion({ body: {} }, res);
        assert.strictEqual(res.codigo, 400);
        assert.strictEqual(res.cuerpo.mensaje, 'Usuario y contraseña son obligatorios');
    });

    it('responde 401 si el usuario no existe', async () => {
        consulta = async () => [[]];
        const res = crearRespuesta();
        await iniciarSesion({ body: { usuario: 'nadie', contrasena: 'Clave123' } }, res);
        assert.strictEqual(res.codigo, 401);
        assert.strictEqual(res.cuerpo.mensaje, 'Error en la autenticación');
    });

    it('responde 401 con el mismo mensaje si la contraseña es incorrecta', async () => {
        consulta = async () => [[{ id: 1, usuario: 'sergio', contrasena: hash }]];
        const res = crearRespuesta();
        await iniciarSesion({ body: { usuario: 'sergio', contrasena: 'incorrecta' } }, res);
        assert.strictEqual(res.codigo, 401);
        assert.strictEqual(res.cuerpo.mensaje, 'Error en la autenticación');
        assert.strictEqual(res.cuerpo.token, undefined);
    });

    it('responde 200 con un token válido y sin exponer la contraseña', async () => {
        consulta = async () => [[{ id: 5, usuario: 'sergio', contrasena: hash }]];
        const res = crearRespuesta();
        await iniciarSesion({ body: { usuario: 'sergio', contrasena: 'Clave123' } }, res);
        assert.strictEqual(res.codigo, 200);
        assert.strictEqual(res.cuerpo.mensaje, 'Autenticación satisfactoria');
        assert.deepStrictEqual(res.cuerpo.usuario, { id: 5, usuario: 'sergio' });
        // El token debe poder verificarse con la clave secreta y traer los datos del usuario
        const datos = jwt.verify(res.cuerpo.token, process.env.JWT_SECRET);
        assert.strictEqual(datos.id, 5);
        assert.strictEqual(datos.usuario, 'sergio');
        assert.ok(!JSON.stringify(res.cuerpo).includes(hash));
    });

    it('responde 500 si la base de datos falla', async () => {
        silenciarErrores();
        consulta = async () => {
            throw new Error('fallo de conexión');
        };
        const res = crearRespuesta();
        await iniciarSesion({ body: { usuario: 'sergio', contrasena: 'Clave123' } }, res);
        assert.strictEqual(res.codigo, 500);
        mock.restoreAll();
    });
});
