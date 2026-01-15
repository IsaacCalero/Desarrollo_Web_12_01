const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const router = express.Router();

// Base de datos volátil
// Array simulado de usuarios para pruebas (en producción usar una BD real)
let users = [
  {
    id: 1,
    email: 'admin@example.com',
    password: '$2a$10$YourHashedPasswordHere',
    name: 'Administrador',
    role: 'admin',
    createdAt: new Date('2024-01-01')
  }
];
// ID autoincremental para nuevos usuarios
let nextId = 2;

// --- REGISTRO ---
// Ruta POST para registrar un nuevo usuario
router.post('/register', async (req, res) => {
  try {
    // Extrae datos del body de la request
    const { email, password, name } = req.body;

    // Validaciones básicas: verifica que todos los campos estén presentes
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Faltan datos requeridos' });
    }

    // Hashea la contraseña con bcrypt para seguridad
    const hashed = await bcrypt.hash(password, 10);
    // Crea un nuevo objeto de usuario
    const newUser = {
      id: nextId++,
      email,
      password: hashed,
      name,
      role: 'user',
      createdAt: new Date()
    };

    // Añade el usuario al array simulado
    users.push(newUser);

    // Genera un token JWT con datos del usuario
    const accessToken = jwt.sign(
      { userId: newUser.id, role: newUser.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Crea una versión limpia del usuario sin la contraseña
    const { password: _, ...cleanUser } = newUser;

    // Configuración de la Cookie con nombre diferente
    // Envía respuesta con cookie HTTP-only y datos del usuario
    res.status(201)
      .cookie('auth_session', accessToken, {
        httpOnly: true,
        secure: false, // Cambiar a true en producción
        sameSite: 'lax',
        maxAge: 86400000 // 24h
      })
      .json({
        status: 'success',
        message: 'Registro completado',
        user: cleanUser
      });

  } catch (error) {
    // Manejo de errores internos
    res.status(500).json({ error: 'Fallo interno en registro' });
  }
});

// --- LOGIN ---
// Ruta POST para iniciar sesión
router.post('/login', async (req, res) => {
  try {
    // Extrae email y password del body
    const { email, password } = req.body;

    // Busca el usuario por email
    const user = users.find(u => u.email === email);
    // Verifica si existe y si la contraseña coincide
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Acceso denegado: Datos incorrectos' });
    }

    // Genera token JWT para la sesión
    const accessToken = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Versión limpia del usuario sin contraseña
    const { password: _, ...cleanUser } = user;

    // IMPORTANTE: Eliminamos el envío del token por el JSON
    // Envía cookie con el token y respuesta JSON
    res.cookie('auth_session', accessToken, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge: 86400000
    }).json({
      status: 'success',
      message: 'Sesión iniciada correctamente',
      user: cleanUser
    });

  } catch (error) {
    // Manejo de errores internos
    res.status(500).json({ error: 'Fallo interno en login' });
  }
});

// --- MIDDLEWARE DE AUTENTICACIÓN ---
// Función middleware para verificar la sesión del usuario
function checkUserSession(req, res, next) {
  // Buscamos la cookie con el nuevo nombre
  // Obtiene el token de la cookie
  const sessionToken = req.cookies.auth_session; 

  // Si no hay token, error 401
  if (!sessionToken) {
    return res.status(401).json({ error: 'No existe una sesión activa' });
  }

  // Verifica el token JWT
  jwt.verify(sessionToken, process.env.JWT_SECRET, (err, decoded) => {
    // Si hay error, sesión inválida
    if (err) {
      return res.status(403).json({ error: 'Sesión inválida' });
    }
    // Añade el usuario decodificado a req
    req.user = decoded;
    // Continúa
    next();
  });
}

// Ruta GET para obtener datos del usuario actual, requiere autenticación
router.get('/me', checkUserSession, (req, res) => {
  // Busca el usuario por ID del token decodificado
  const user = users.find(u => u.id === req.user.userId);
  // Si no se encuentra, error 404
  if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
  // Versión limpia sin contraseña
  const { password: _, ...cleanUser } = user;
  // Responde con los datos del usuario
  res.json(cleanUser);
});

// Exporta el router para usarlo en server.js
module.exports = router;