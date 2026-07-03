# SecureWallet — Preguntas para la Defensa Oral

## Preguntas conceptuales probables (OWASP Top 10 + decisiones de diseño)

### 1. ¿Qué es OWASP Top 10 y por qué es importante?
Es una lista publicada por OWASP que clasifica los 10 riesgos de seguridad más críticos en aplicaciones web. Es importante porque guía a desarrolladores a priorizar los controles que realmente importan. En SecureWallet cada RS mapea a una categoría OWASP (RS-01 → A01 Broken Access Control, RS-03 → A02 Cryptographic Failures, etc.).

### 2. ¿Cómo protegiste contra Broken Access Control (A01)?
Con dos mecanismos: (1) **UUID públicos** — cada wallet y transacción tiene un UUID, no el id autoincrement. El backend siempre verifica que `userId` coincida con el usuario autenticado. (2) **RBAC en servidor** — el guard `RolesGuard` verifica que el usuario tenga rol ADMIN antes de permitir acceso a `/admin/*`. Nunca confío en el frontend para decidir autorización.

### 3. ¿Por qué usaste bcrypt con cost 12 y no MD5/SHA1?
bcrypt es un algoritmo **adaptativo** diseñado para hashing de contraseñas: incluye un salt incorporado y es **lento por diseño** (cost 12 ~250ms por hash), lo que hace inviable un ataque de fuerza bruta aunque la base de datos se filtre. MD5 y SHA1 son algoritmos de hashing rápidos diseñados para integridad, no para contraseñas; se pueden romper en milisegundos con GPUs.

### 4. ¿Cómo evitaste inyección SQL (A03)?
Nunca concateno strings para construir queries SQL. Todo el acceso a datos usa **TypeORM** con parámetros enlazados: `find()`, `findOne()`, `createQueryBuilder().where('id = :id', { id })`. Además, **class-validator** con `ValidationPipe({ whitelist: true })` rechaza cualquier campo no definido en los DTOs, evitando mass assignment.

### 5. ¿Cómo evitaste condiciones de carrera en transferencias (A04)?
Cada transferencia se ejecuta dentro de una **transacción de base de datos** usando `DataSource.createQueryRunner()`. Dentro de la transacción, hago `SELECT ... FOR UPDATE` (también conocido como `pessimistic_write` en TypeORM) sobre ambas billeteras (origen y destino). Esto bloquea las filas hasta que la transacción termina, impidiendo que dos requests concurrentes lean el mismo saldo y generen débitos dobles o saldos negativos.

### 6. ¿Para qué sirve Idempotency-Key?
Para evitar **dobles cobros** si el cliente retransmite una petición (por timeout, error de red, etc.). El cliente genera un UUID único y lo envía en el header `Idempotency-Key`. El backend guarda la transferencia pendiente con esa key; si recibe otra petición con la misma key, devuelve el mismo resultado en lugar de procesarla de nuevo.

### 7. ¿Qué configuración de seguridad aplicaste en el servidor (A05)?
- **Helmet**: middleware que establece cabeceras HTTP de seguridad (X-Frame-Options, X-Content-Type-Options, Strict-Transport-Security, etc.)
- **CORS**: restringido al origen del frontend (`FRONTEND_URL`)
- **Errores genéricos**: en producción, el filtro `AllExceptionsFilter` nunca muestra stack traces ni SQL crudo
- **.env**: todas las variables sensibles están en `.env`, no commiteado. Existe `.env.example` como plantilla

### 8. ¿Cómo manejas la autenticación? ¿Por qué access token tan corto y refresh con rotación (A07)?
- **Access token (JWT)**: 15 minutos de vida. Si alguien lo roba, la ventana de ataque es limitada.
- **Refresh token**: vive 7 días, se almacena en BD con `familyId`. Al rotar, el viejo se marca como `isUsed: true`. Si alguien reusa un refresh token ya rotado, se **revoca toda la familia** (todos los tokens con el mismo `familyId`), asumiendo que hubo un robo.
- **Política de contraseñas**: mínimo 10 caracteres, al menos una mayúscula, una minúscula, un dígito y un símbolo.

### 9. ¿Cómo funciona el rate limiting (A07)?
Uso `@nestjs/throttler` con límites específicos por endpoint:
- **Login**: máximo 5 intentos por minuto. Al 6to intento responde **429 Too Many Requests**.
- Además, después de 5 intentos fallidos **consecutivos**, la cuenta se bloquea por 15 minutos.
- **Transferencias**: máximo 10 peticiones por minuto.
- El **CAPTCHA** en registro evita automatización (bots creando cuentas masivamente).

### 10. ¿Cómo implementaste el CAPTCHA?
Es un **CAPTCHA matemático propio**: el servidor genera una operación aritmética simple (ej: "What is 23 + 19?"), guarda la respuesta correcta en BD con un UUID y fecha de expiración (5 min). El cliente resuelve la operación y envía el UUID + respuesta. El servidor verifica que el challenge no esté vencido ni haya sido usado antes.

### 11. ¿Qué registra la bitácora de auditoría (A09)?
La tabla `audit_logs` es **solo INSERT** (nunca DELETE ni UPDATE). Cada registro contiene:
- Acción (LOGIN_SUCCESS, LOGIN_FAILED, MFA_ENABLED, USER_BLOCKED, TOPUP, TRANSFER, etc.)
- UUID y email del usuario
- Detalles del evento
- **IP** y **User-Agent** del cliente
- Timestamp

Solo el rol **ADMIN** puede consultarla vía `GET /admin/audit-logs`.

### 12. ¿Por qué usaste localStorage y no cookies para los tokens (RS-10)?
El backend usa `Authorization: Bearer <token>` (esquema JWT estándar), no cookies. localStorage es accesible desde JavaScript, lo que es un riesgo si hay XSS. Sin embargo:
- React **escapa todo el contenido por defecto** (no usa `innerHTML`)
- Nunca usamos `dangerouslySetInnerHTML`
- Toda validación ocurre en backend

En producción crítica se recomendaría httpOnly cookies + CSRF o un patrón BFF.

### 13. ¿Por qué el frontend no decide la autorización?
Porque el atacante puede modificar el frontend, inspeccionar código, o llamar directo a la API con curl/Postman. Por eso el backend siempre verifica roles en **cada petición** con `RolesGuard`, no importa lo que muestre u oculte la UI.

### 14. ¿Qué pasa si manipulo el UUID de otra billetera en la URL?
No puedes, porque el backend no acepta UUIDs de billetera en la URL. Los endpoints como `GET /wallet` devuelven la billetera del usuario autenticado basado en su JWT, no en un parámetro. Para transacciones, el parámetro UUID pertenece a la confirmación de transferencia, que está atada al `senderId`. Si el UUID no te pertenece, obtienes **404 Not Found**.

### 15. ¿Cómo probarías que el refresh token rotation funciona?
1. Login → obtengo `refreshToken = A`
2. Hago `POST /auth/refresh` con A → obtengo `refreshToken = B`, A queda marcado `isUsed: true`
3. Hago `POST /auth/refresh` con A otra vez → el servidor detecta que A ya fue usado y es `isRevoked: false`, por lo que asume robo y **revoca toda la familia** (B también queda `isRevoked: true`)
4. Hago `POST /auth/refresh` con B → responde "Refresh token revoked"

### 16. ¿Qué es un ValidationPipe con whitelist?
`ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })` es un pipe global de NestJS que:
- **whitelist**: elimina automáticamente propiedades del body que no tienen decorador en el DTO
- **forbidNonWhitelisted**: además, lanza error 400 si se envían propiedades no declaradas
Esto evita **mass assignment** (ej: alguien enviando `{..., "role": "ADMIN"}` en el registro).

## Mapa de cambios típicos solicitados en la defensa

### "Ajustar el rate limit de login de 5 a 3 intentos"
**Archivo:** `backend/src/auth/auth.controller.ts`
**Línea:** `@Throttle({ default: { limit: 5, ttl: 60000 } })`
**Cambio:** `limit: 5` → `limit: 3`

### "Ajustar el rate limit de transfers de 10 a 5"
**Archivo:** `backend/src/transfers/transfers.controller.ts`
**Línea:** `@Throttle({ default: { limit: 10, ttl: 60000 } })`
**Cambio:** `limit: 10` → `limit: 5`

### "Aumentar/disminuir el costo de bcrypt"
**Archivo:** `backend/src/users/users.service.ts`
**Línea:** `const rounds = parseInt(this.configService.get<string>('BCRYPT_ROUNDS', '12'), 10);`
**Cambio:** Cambiar `'12'` por otro número, o modificar `BCRYPT_ROUNDS` en `.env`

### "Cambiar el tiempo de expiración del access token"
**Archivo:** `backend/src/auth/auth.service.ts` (método `generateTokens`)
**Archivo:** `backend/.env`
**Línea:** `expiresIn: this.configService.get<string>('JWT_ACCESS_EXPIRATION', '15m')`
**Cambio:** Modificar `'15m'` o cambiar `JWT_ACCESS_EXPIRATION` en `.env`

### "Agregar un nuevo rol (ej: MODERATOR)"
**Archivo:** `backend/src/users/entities/user.entity.ts`
**Línea:** `export enum UserRole { USER = 'USER', ADMIN = 'ADMIN' }`
**Cambio:** Agregar `MODERATOR = 'MODERATOR'`
Luego decorar el controlador con `@Roles(UserRole.ADMIN, UserRole.MODERATOR)` donde corresponda.

### "Deshabilitar un endpoint público"
**Archivo:** El controller correspondiente (ej: `backend/src/captcha/captcha.controller.ts`)
**Cambio:** Agregar `@UseGuards(JwtAuthGuard)` al método.

### "Cambiar el límite de bloqueo de 5 fallos a 3"
**Archivo:** `backend/src/users/users.service.ts`
**Línea:** `if (user.failedAttempts >= 5)`
**Cambio:** `5` → `3`

### "Ajustar el tiempo de bloqueo de 15 a 30 minutos"
**Archivo:** `backend/src/users/users.service.ts`
**Línea:** `user.blockedUntil = new Date(Date.now() + 15 * 60 * 1000);`
**Cambio:** `15` → `30`

### "Cambiar almacenamiento de tokens de localStorage a sessionStorage"
**Archivo:** `frontend/src/utils/storage.ts`
**Cambio:** Reemplazar `localStorage` por `sessionStorage` en todas las funciones.

### "Deshabilitar la verificación TOTP para montos > 500"
**Archivo:** `backend/src/transfers/transfers.service.ts`
**Línea:** `const requiresTotp = amount > 500;`
**Cambio:** Cambiar a `false` o cambiar el umbral.
