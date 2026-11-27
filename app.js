// Punto de entrada del servicio web de registro e inicio de sesión
require('dotenv').config();
const express = require('express');
const authRoutes = require('./src/routes/authRoutes');
const usuariosRoutes = require('./src/routes/usuariosRoutes');
const { probarConexion } = require('./src/config/db');

const app = express();
const puerto = process.env.PORT || 3000;

// Permite recibir y leer cuerpos de petición en formato JSON
app.use(express.json());

// Todas las rutas de autenticación cuelgan de /api
app.use('/api', authRoutes);

// Las rutas de usuarios están protegidas con token (ver src/middlewares/auth.js)
app.use('/api/usuarios', usuariosRoutes);

// Ruta raíz para comprobar que el servicio está activo
app.get('/', (req, res) => {
    res.json({ ok: true, mensaje: 'Servicio web de autenticación activo' });
});

// Arranca el servidor solo si la clave secreta está configurada y la base de datos responde
async function iniciarServidor() {
    // Sin la clave secreta no se pueden firmar ni verificar tokens: se avisa y no se arranca
    if (!process.env.JWT_SECRET) {
        console.error('Falta la variable JWT_SECRET en el archivo .env');
        process.exit(1);
    }
    try {
        await probarConexion();
        app.listen(puerto, () => {
            console.log(`Servidor escuchando en http://localhost:${puerto}`);
        });
    } catch (error) {
        console.error('No se pudo iniciar el servidor');
        process.exit(1);
    }
}

iniciarServidor();
