// Rutas de usuarios del servicio web: todas exigen un token válido
const { Router } = require('express');
const { listar } = require('../controllers/usuariosController');
const { verificarToken } = require('../middlewares/auth');

const router = Router();

// Todas las rutas de este archivo pasan primero por la verificación del token
router.use(verificarToken);

// GET /api/usuarios -> lista los usuarios registrados
router.get('/', listar);

module.exports = router;
