## Preguntas de Reflexión (EN SUS PROPIAS PALABRAS)

### Conceptuales:

1. **¿Qué vulnerabilidades de seguridad previenen las cookies HTTP-only que localStorage no puede prevenir? Crea una analogia de ejemplo para tu explicación**

   Las cookies HTTP-only evitan que el código malicioso en la página web acceda a ellas, lo que previene ataques como XSS donde alguien inyecta scripts para robar datos. localStorage no tiene esa protección porque cualquier script en la página puede leerlo. Analogía: Es como tener tu dinero en una caja fuerte que solo el banco puede abrir (cookies HTTP-only), versus tenerlo en un cajón de tu escritorio que cualquiera en la casa puede revisar (localStorage).

2. **¿Por qué es importante el atributo `sameSite: 'strict'` en las cookies?** Investiga: ¿Qué es un ataque CSRF (explica con una analogía) y cómo lo previene este atributo?

   Es importante porque evita que las cookies se envíen automáticamente en solicitudes de otros sitios, protegiendo contra ataques CSRF. Un ataque CSRF es como si alguien te roba tu firma y la pone en un cheque falso para que el banco lo acepte sin que tú lo sepas. El atributo 'strict' asegura que las cookies solo se usen en el mismo sitio, bloqueando esas solicitudes cruzadas.

3. **¿En qué escenarios NO sería recomendable usar cookies para autenticación, explica porque?**

   No las usaría si necesito guardar mucha información, porque las cookies tienen límite de tamaño (como 4KB), o si es en computadoras públicas donde cualquiera podría verlas. También si no quiero que persistan mucho tiempo o si hay problemas con dominios diferentes, porque pueden ser inseguras sin configuraciones extras.

### Técnicas:

4. **¿Qué pasaría si olvidas agregar `credentials: 'include'` en las peticiones fetch del frontend?** Experimenta: Elimina temporalmente esta línea y describe el comportamiento observado.

   Si lo olvidas, las cookies no se envían con las peticiones, así que el servidor no sabe que estás logueado y te trata como si no lo estuvieras. Probé quitándolo y vi que las solicitudes fallaban con errores de autenticación, como si el login no funcionara.

5. **¿Por qué necesitamos configurar CORS con `credentials: true` en el backend?** Investiga: ¿Qué política de seguridad del navegador está en juego aquí?

   Lo necesitamos para permitir que las cookies se envíen en solicitudes de otros dominios. La política del navegador es la Same-Origin Policy, que bloquea el envío de credenciales como cookies a sitios diferentes por seguridad, para evitar que sitios maliciosos roben datos. Con 'true', le decimos al navegador que está bien.

6. **¿Cómo afecta el uso de cookies a la arquitectura si decides separar frontend y backend en dominios diferentes?** Investiga sobre cookies de terceros y las restricciones del navegador.

   Complica las cosas porque las cookies se convierten en "de terceros" y los navegadores las restringen mucho, como bloqueándolas por defecto en algunos casos. Tendrías que configurar CORS y usar atributos como 'secure' y 'sameSite' correctamente, o considerar otras formas de autenticación. Básicamente, hace que sea más difícil mantener la sesión segura entre dominios separados.

### Casos Prácticos:

7. **Si estas implementando un mecanismo de "recordarme":**
   - ¿Cómo modificarías `maxAge` de la cookie?
   - ¿Qué consideraciones de seguridad debes tener?

   Cambiaría maxAge a algo más largo, como 7 días en segundos (604800), para que dure más tiempo. Para seguridad, usaría 'secure' para HTTPS, 'httpOnly' para que no se acceda desde JS, y 'sameSite' para evitar CSRF. También pensaría en si es buena idea recordar tanto tiempo en dispositivos compartidos.

8. **Maneja la expiración del token de forma elegante:**
   - ¿Cómo manejarías a nivel de UX (experiencia de usuario) la expiración del token?
   - ¿Cómo redirigirías al login sin perder el contexto de lo que estaba haciendo?

   Mostraría un mensaje amigable como "Tu sesión expiró, por favor inicia sesión de nuevo" y redirigiría al login. Para no perder contexto, guardaría la página actual o el formulario en localStorage antes de redirigir, y después del login lo restauraría para que el usuario siga donde estaba.

### Debugging:

9. **Imagina que recibes el error "Cannot set headers after they are sent to the client":**
    - ¿Qué podría estar causándolo en el contexto de cookies?
    - ¿En qué orden deben ejecutarse `res.cookie()` y `res.json()`?

   Podría ser porque estoy intentando enviar múltiples respuestas, como llamar res.json() dos veces o después de res.cookie(). En el contexto de cookies, si configuro la cookie después de enviar la respuesta, pasa eso. res.cookie() debe ir antes de res.json(), porque primero configuras headers y luego envías el cuerpo.

10. **Las cookies no se están guardando en el navegador:**
    - Lista 3 posibles causas y cómo verificarias cada una (algunas causas podrían tener mas de una solución)

    1. El dominio no coincide: Verifica en las dev tools del navegador si la cookie tiene el dominio correcto; si no, ajusta el atributo 'domain' en el servidor.
    2. Falta 'secure' en HTTP: Si no es HTTPS, no se guarda; verifica habilitando HTTPS o quitando 'secure' para pruebas locales.
    3. Bloqueo del navegador: Podría estar bloqueando cookies de terceros; verifica en configuraciones de privacidad y usa 'sameSite' apropiado, o prueba en modo incógnito.

### Arquitectura:

11. **Compara localStorage vs Cookies:**
    - Crea una tabla con al menos 5 criterios de comparación
    - ¿Describe un caso específico en el que usarías cada uno respectivamente y porque?

    | Criterio          | localStorage                          | Cookies                               |
    |-------------------|---------------------------------------|---------------------------------------|
    | Capacidad         | Hasta 5-10MB                          | Solo 4KB                              |
    | Seguridad         | Accesible desde JS, vulnerable a XSS  | HTTP-only previene XSS                |
    | Expiración        | No expira automáticamente             | Se puede setear con maxAge            |
    | Envío automático  | No se envía con requests              | Sí, con cada request al dominio       |
    | Uso típico       | Datos no sensibles, como preferencias| Autenticación y sesiones              |

    Usaría localStorage para guardar preferencias del usuario, como el tema oscuro, porque no es sensible y no necesita enviarse al servidor. Usaría cookies para login, porque se envían automáticamente y el servidor las lee para verificar quién eres.

12. **Diseña una estrategia de migración (en algún ámbito, stack tecnológico, infraestructura, dominio, etc) para una aplicación en producción:**
    - ¿Cómo harías la transición sin afectar a usuarios activos? Describe con un ejemplo práctico en el ámbito seleccionado
    - ¿Qué pasos de rollback implementarías?

    Elegí migrar a un nuevo servidor en la nube. Para no afectar usuarios, usaría un load balancer que envíe parte del tráfico al nuevo servidor gradualmente (como 10% al día), monitoreando errores. Una vez que todo esté bien, cambio todo el tráfico. Para rollback, tendría una copia del código anterior lista para desplegar rápido, y un botón en el load balancer para revertir el tráfico al servidor viejo si algo sale mal.