// Usamos la nueva ruta v1 definida en el server.js de Isaac
// URL base de la API de autenticación
const API_URL = 'http://localhost:3000/api/v1/auth';

// Objeto que contiene métodos para manejar autenticación
export const authService = {
  // Registrar nuevo usuario
  // Método asíncrono para registrar un usuario enviando email, password y name
  register: async (email, password, name) => {
    // Hace una petición POST al endpoint de registro
    const response = await fetch(`${API_URL}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name }),
      credentials: 'include' // Obligatorio para recibir la cookie del servidor
    });

    // Parsea la respuesta JSON
    const data = await response.json();
    // Si la respuesta no es ok, lanza error
    if (!response.ok) {
      throw new Error(data.error || 'Fallo en la creación de cuenta');
    }

    // DIFERENCIA: Solo guardamos datos públicos del usuario, NUNCA el token
    // Guarda los datos del usuario en localStorage para la UI
    localStorage.setItem('user_data', JSON.stringify(data.user));
    // Retorna los datos
    return data;
  },

  // Iniciar sesión
  // Método asíncrono para iniciar sesión con email y password
  login: async (email, password) => {
    // Petición POST al endpoint de login
    const response = await fetch(`${API_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
      credentials: 'include' // Permite que el navegador guarde la cookie 'auth_session'
    });

    // Parsea respuesta
    const data = await response.json();
    // Verifica si es ok
    if (!response.ok) {
      throw new Error(data.error || 'Credenciales no válidas');
    }

    // Persistimos solo la info del perfil para la UI
    // Guarda datos del usuario en localStorage
    localStorage.setItem('user_data', JSON.stringify(data.user));
    // Retorna datos
    return data;
  },

  // Cerrar sesión
  // Método para cerrar sesión eliminando datos locales
  logout: () => {
    // Eliminamos la info local
    // Remueve los datos del usuario de localStorage
    localStorage.removeItem('user_data');
    // Nota: Para borrar la cookie HttpOnly, el backend debería tener un endpoint de logout
  },

  // Obtener usuario actual (para persistencia de la interfaz)
  // Método para obtener el usuario actual desde localStorage
  getCurrentUser: () => {
    // Recupera la cadena JSON del usuario
    const userStr = localStorage.getItem('user_data');
    // Parsea y retorna, o null si no existe
    return userStr ? JSON.parse(userStr) : null;
  },

  // Obtener perfil desde el servidor (Ruta Protegida)
  // Método asíncrono para obtener el perfil del usuario desde el servidor
  getProfile: async () => {
    // Petición GET al endpoint /me
    const response = await fetch(`${API_URL}/me`, {
      method: 'GET',
      credentials: 'include' // El navegador envía la cookie automáticamente
    });

    // Si no es ok, lanza error
    if (!response.ok) {
      throw new Error('No se pudo recuperar el perfil');
    }

    // Retorna la respuesta parseada
    return response.json();
  },

  // Método genérico para peticiones que requieren estar logueado
  // Método auxiliar para hacer peticiones autenticadas
  fetchWithAuth: async (url, options = {}) => {
    // Configura la petición con credenciales incluidas
    const config = {
      ...options,
      credentials: 'include', // Clave para que la cookie viaje al servidor
      headers: {
        ...options.headers,
        'Content-Type': 'application/json'
      }
    };

    // Hace la petición
    const response = await fetch(url, config);
    
    // Si es 401 o 403, cierra sesión y redirige
    if (response.status === 401 || response.status === 403) {
      authService.logout();
      window.location.href = '/login';
      throw new Error('Sesión no autorizada');
    }

    // Retorna la respuesta
    return response;
  }
};