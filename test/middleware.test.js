// Pruebas unitarias del middleware de seguridad (verificarToken)
const { describe, it } = require('node:test');
const assert = require('node:assert');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'clave_de_pruebas';
const { verificarToken } = require('../src/middlewares/auth');

// Respuesta simulada que guarda el código y el cuerpo que envía el middleware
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

// Ejecuta el middleware con un encabezado Authorization y devuelve lo que ocurrió
function ejecutar(authorization) {
    const req = { headers: authorization === undefined ? {} : { authorization } };
    const res = crearRespuesta();
    let siguienteLlamado = false;
    verificarToken(req, res, () => {
        siguienteLlamado = true;
    });
    return { req, res, siguienteLlamado };
}

describe('verificarToken', () => {
    it('rechaza la petición sin encabezado Authorization', () => {
        const { res, siguienteLlamado } = ejecutar(undefined);
        assert.strictEqual(res.codigo, 401);
        assert.strictEqual(res.cuerpo.mensaje, 'Token inválido o ausente');
        assert.strictEqual(siguienteLlamado, false);
    });

    it('rechaza un encabezado que no usa el esquema Bearer', () => {
        const { res, siguienteLlamado } = ejecutar('Basic abc123');
        assert.strictEqual(res.codigo, 401);
        assert.strictEqual(siguienteLlamado, false);
    });

    it('rechaza un token firmado con otra clave', () => {
        const token = jwt.sign({ id: 1, usuario: 'sergio' }, 'otra_clave');
        const { res, siguienteLlamado } = ejecutar(`Bearer ${token}`);
        assert.strictEqual(res.codigo, 401);
        assert.strictEqual(res.cuerpo.mensaje, 'Token inválido o ausente');
        assert.strictEqual(siguienteLlamado, false);
    });

    it('rechaza un token vencido con un mensaje propio', () => {
        const token = jwt.sign({ id: 1, usuario: 'sergio' }, process.env.JWT_SECRET, { expiresIn: -10 });
        const { res, siguienteLlamado } = ejecutar(`Bearer ${token}`);
        assert.strictEqual(res.codigo, 401);
        assert.strictEqual(res.cuerpo.mensaje, 'La sesión ha expirado, inicie sesión nuevamente');
        assert.strictEqual(siguienteLlamado, false);
    });

    it('deja pasar un token válido y guarda los datos del usuario en la petición', () => {
        const token = jwt.sign({ id: 7, usuario: 'sergio' }, process.env.JWT_SECRET, { expiresIn: '1h' });
        const { req, res, siguienteLlamado } = ejecutar(`Bearer ${token}`);
        assert.strictEqual(siguienteLlamado, true);
        assert.strictEqual(res.codigo, null);
        assert.strictEqual(req.usuario.id, 7);
        assert.strictEqual(req.usuario.usuario, 'sergio');
    });
});
