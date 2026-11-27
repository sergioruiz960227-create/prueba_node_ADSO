// Middleware de seguridad: exige un token JWT válido en las rutas protegidas
const jwt = require('jsonwebtoken');

// Verifica el token enviado en el encabezado Authorization con el formato: Bearer <token>
function verificarToken(req, res, next) {
    const encabezado = req.headers.authorization || '';
    const [tipo, token] = encabezado.split(' ');
    if (tipo !== 'Bearer' || !token) {
        return res.status(401).json({ ok: false, mensaje: 'Token inválido o ausente' });
    }
    try {
        // Si la firma no coincide o el token venció, jwt.verify lanza un error
        req.usuario = jwt.verify(token, process.env.JWT_SECRET);
        return next();
    } catch (error) {
        const mensaje =
            error.name === 'TokenExpiredError'
                ? 'La sesión ha expirado, inicie sesión nuevamente'
                : 'Token inválido o ausente';
        return res.status(401).json({ ok: false, mensaje });
    }
}

module.exports = { verificarToken };
