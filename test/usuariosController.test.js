// Pruebas unitarias del controlador de usuarios (listado de usuarios registrados)
const { describe, it, mock } = require('node:test');
const assert = require('node:assert');

// Se reemplaza el pool de MySQL por uno simulado, para probar sin base de datos
let consulta = async () => [[]];
const rutaDb = require.resolve('../src/config/db');
require.cache[rutaDb] = {
    id: rutaDb,
    filename: rutaDb,
    loaded: true,
    exports: { pool: { query: (...argumentos) => consulta(...argumentos) } }
};

const { listar } = require('../src/controllers/usuariosController');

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

describe('listar', () => {
    it('responde 200 con el total y los datos de los usuarios', async () => {
        const filas = [
            { id: 1, usuario: 'ana', fecha_registro: new Date('2026-11-20T10:00:00Z') },
            { id: 2, usuario: 'luis', fecha_registro: new Date('2026-11-21T10:00:00Z') }
        ];
        consulta = async () => [filas];
        const res = crearRespuesta();
        await listar({}, res);
        assert.strictEqual(res.codigo, 200);
        assert.strictEqual(res.cuerpo.ok, true);
        assert.strictEqual(res.cuerpo.total, 2);
        assert.deepStrictEqual(res.cuerpo.datos, filas);
    });

    it('nunca pide la contraseña a la base de datos', async () => {
        let sqlEjecutado = '';
        consulta = async (sql) => {
            sqlEjecutado = sql;
            return [[]];
        };
        await listar({}, crearRespuesta());
        assert.match(sqlEjecutado, /SELECT id, usuario, fecha_registro FROM usuarios/);
        assert.doesNotMatch(sqlEjecutado, /contrasena/i);
    });

    it('responde 500 si la base de datos falla', async () => {
        mock.method(console, 'error', () => {});
        consulta = async () => {
            throw new Error('fallo de conexión');
        };
        const res = crearRespuesta();
        await listar({}, res);
        assert.strictEqual(res.codigo, 500);
        assert.strictEqual(res.cuerpo.mensaje, 'Error interno del servidor');
        mock.restoreAll();
    });
});
