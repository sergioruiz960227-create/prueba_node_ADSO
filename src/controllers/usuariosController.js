// Controlador de usuarios: consulta de los usuarios registrados
const { pool } = require('../config/db');

// Lista los usuarios registrados.
// Solo se piden id, usuario y fecha de registro: la contraseña nunca sale de la base de datos, ni cifrada
async function listar(req, res) {
    try {
        const [filas] = await pool.query('SELECT id, usuario, fecha_registro FROM usuarios ORDER BY id');
        return res.status(200).json({ ok: true, total: filas.length, datos: filas });
    } catch (error) {
        console.error('Error al listar los usuarios:', error.message);
        return res.status(500).json({ ok: false, mensaje: 'Error interno del servidor' });
    }
}

module.exports = { listar };
