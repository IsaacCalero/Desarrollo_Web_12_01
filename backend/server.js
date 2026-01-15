const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
require('dotenv').config();

const app = express();

// --- CONFIGURACIÓN DE MIDDLEWARES ---

// 1. Configuración de CORS profesional
// Permitimos el origen del frontend y habilitamos el envío de credenciales (cookies)
// Configura CORS para permitir solicitudes desde el frontend local y enviar cookies
app.use(cors({
  origin: 'http://localhost:5173', // Ajusta según el puerto de tu Vite/React
  credentials: true
}));

// 2. Parsers para lectura de datos
// Middleware para parsear JSON en el body de las requests
app.use(express.json());
// Middleware para parsear cookies, necesario para acceder a req.cookies
app.use(cookieParser()); // Vital para que req.cookies funcione

// --- MIDDLEWARE DE AUTENTICACIÓN PERSONALIZADO ---

/**
 * Verifica la existencia y validez de la cookie de sesión.
 * Se usa un nombre de cookie diferente: 'auth_session'
 * Middleware que comprueba si hay una cookie de sesión válida.
 * Si no, devuelve error 401. Si es inválida, error 403.
 * Si es válida, decodifica el JWT y lo añade a req.user.
 */
const checkUserSession = (req, res, next) => {
  // Obtiene el token de sesión de las cookies
  const sessionToken = req.cookies.auth_session;

  // Si no hay token, acceso denegado
  if (!sessionToken) {
    return res.status(401).json({ 
      status: 'error',
      message: 'Acceso denegado: No se encontró una sesión activa' 
    });
  }

  // Importa JWT para verificar el token
  const jwt = require('jsonwebtoken');
  try {
    // Verifica y decodifica el token usando la clave secreta
    const decoded = jwt.verify(sessionToken, process.env.JWT_SECRET);
    // Añade el usuario decodificado a la request
    req.user = decoded;
    // Continúa con el siguiente middleware
    next();
  } catch (error) {
    // Si el token es inválido o expirado, error 403
    return res.status(403).json({ 
      status: 'error',
      message: 'La sesión ha expirado o es inválida' 
    });
  }
};

// --- DEFINICIÓN DE RUTAS ---

// Importación de las rutas de autenticación
// Carga las rutas de auth desde el archivo routes/auth.js
const authRoutes = require('./routes/auth');

// Versión 1 de la API para diferenciar el proyecto
// Monta las rutas de auth bajo /api/v1/auth
app.use('/api/v1/auth', authRoutes);

// Ruta protegida de prueba con el nuevo middleware
// Endpoint que requiere autenticación, devuelve datos privados
app.get('/api/v1/protected-data', checkUserSession, (req, res) => {
  // Responde con éxito, incluyendo datos del usuario y hora del servidor
  res.json({ 
    status: 'success', 
    data: {
      message: 'Este contenido es privado y tú tienes acceso',
      user: req.user,
      serverTime: new Date().toISOString()
    }
  });
});

// Endpoint de estado del servidor
// Ruta raíz que confirma que el servidor está operativo
app.get('/', (req, res) => {
  res.send('🛡️ Isaac Auth Server v1.0 - Operational');
});

// --- LANZAMIENTO DEL SERVIDOR ---

// Puerto del servidor, por defecto 3000 si no está en .env
const PORT = process.env.PORT || 3000;
// Inicia el servidor y muestra mensaje en consola
app.listen(PORT, () => {
  console.log(`
  **********************************************
  🚀 Isaac Server
  📡 Puerto: ${PORT}
  🔗 API Base: http://localhost:${PORT}/api/v1
  **********************************************
  `);
});