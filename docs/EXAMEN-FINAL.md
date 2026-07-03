# INF781 · SEGURIDAD DE SOFTWARE — EXAMEN FINAL
## Proyecto integrador: Billetera Electrónica Segura — "SecureWallet"

**Docente:** M. Sc. Huáscar Fedor Gonzales Guzmán
**Gestión:** I/2026
**Modalidad:** Proyecto individual
**Ponderación:** 100 puntos
**Entrega:** Repositorio GitHub + defensa oral

### 1. Competencia a evaluar
Diseñar, implementar y verificar una aplicación completa (frontend + backend API REST) aplicando de forma sistemática controles de seguridad contra las vulnerabilidades del OWASP Top 10 (2021), gestionando autenticación robusta, autorización granular, protección de datos sensibles y trazabilidad de operaciones financieras, con actitud crítica y ética profesional.

### 2. Descripción del proyecto
Desarrollar SecureWallet, una billetera electrónica que permite a los usuarios registrar una cuenta, cargar saldo, enviar y recibir dinero entre usuarios de la plataforma, y consultar su historial de movimientos. Al tratarse de una aplicación financiera, la seguridad no es una característica opcional: es el objeto central de la evaluación.

#### 2.1 Arquitectura elegida
Backend NestJS + Passport-JWT, Frontend React+Vite (SPA web), PostgreSQL.

### 3. Requerimientos funcionales (30 pts)
- **RF-01:** Registro de usuario con nombre completo, CI, correo, teléfono y contraseña. Al registrarse se crea automáticamente una billetera con saldo 0.00 Bs.
- **RF-02:** Inicio de sesión con correo y contraseña. Tras 5 intentos fallidos consecutivos la cuenta se bloquea temporalmente por 15 minutos.
- **RF-03:** Verificación en dos pasos (MFA/TOTP) con Google Authenticator: activación mediante código QR y exigencia del código de 6 dígitos en el login cuando esté habilitada.
- **RF-04:** Consulta de saldo y datos del perfil del usuario autenticado.
- **RF-05:** Recarga de saldo (simulada): el usuario ingresa un monto y su saldo se incrementa. Registrar la operación como movimiento tipo RECARGA.
- **RF-06:** Transferencia entre usuarios: envío de dinero a otro usuario identificado por correo o número de teléfono, con verificación de saldo suficiente, monto mínimo 1.00 Bs y máximo 5000.00 Bs por operación.
- **RF-07:** Confirmación de transferencia en dos pasos: antes de ejecutarse, el sistema muestra el nombre del destinatario y solicita confirmación explícita (y el código TOTP si el monto supera 500.00 Bs).
- **RF-08:** Historial de movimientos paginado del usuario autenticado (recargas, envíos y recepciones), con fecha, tipo, monto, contraparte y saldo resultante.
- **RF-09:** Panel de administrador: listado de usuarios, bloqueo/desbloqueo de cuentas y consulta de la bitácora de auditoría. Solo accesible al rol ADMIN.
- **RF-10:** Cierre de sesión que invalide efectivamente el token/refresh token en el servidor (no solo borrado en el cliente).

### 4. Requerimientos de seguridad (40 pts)
- **RS-01 (A01 – Broken Access Control):** UUID como identificador público. Un usuario jamás puede acceder a datos de otro.
- **RS-02 (A01 – Broken Access Control):** RBAC (USER, ADMIN). /admin/* protegido con 403.
- **RS-03 (A02 – Cryptographic Failures):** bcrypt cost >= 12. Nunca exponer hash/TOTP secret.
- **RS-04 (A03 – Injection):** TypeORM con parámetros. class-validator + ValidationPipe whitelist.
- **RS-05 (A04 – Insecure Design):** Transacciones BD con FOR UPDATE. Idempotency-Key.
- **RS-06 (A05 – Security Misconfiguration):** CORS, helmet, errores genéricos, .env.
- **RS-07 (A07 – Identification & Authentication Failures):** Access token <= 15 min, refresh con rotación + detección reúso. Password policy.
- **RS-08 (A07 – Identification & Authentication Failures):** Rate limit login 5/min, transfers 10/min. CAPTCHA en registro.
- **RS-09 (A09 – Security Logging & Monitoring):** Auditoría inmutable con IP, user-agent. Solo ADMIN.
- **RS-10 (XSS / CSRF, transversal):** Sin innerHTML sin sanitizar. Almacenamiento token justificado.

### 5. Endpoints mínimos de la API
Prefijo base: `/api/v1`.

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| POST | /auth/register | Público | Registro + CAPTCHA |
| POST | /auth/login | Público | Login |
| POST | /auth/mfa/verify | Público* | Verifica TOTP |
| POST | /auth/refresh | Público* | Rota refresh token |
| POST | /auth/logout | USER | Revoca tokens |
| POST | /auth/mfa/enable | USER | Activa MFA + QR |
| GET | /me | USER | Perfil |
| GET | /wallet | USER | Saldo |
| POST | /wallet/topup | USER | Recarga |
| POST | /transfers | USER | Crear transferencia |
| POST | /transfers/{uuid}/confirm | USER | Confirmar |
| GET | /transactions | USER | Historial |
| GET | /admin/users | ADMIN | Lista usuarios |
| PATCH | /admin/users/{uuid}/block | ADMIN | Bloquear/desbloquear |
| GET | /admin/audit-logs | ADMIN | Bitácora |

### 6. Entregables
- **E1:** Repositorio GitHub con /backend y /frontend
- **E2:** README.md con instrucciones, .env.example, seeders, credenciales demo
- **E3:** Colección Postman exportada

### 7. Defensa oral
Individual. Debo explicar y modificar código en vivo.

### 8. Rúbrica (100 pts)
1. RF-01 a RF-10: 30 pts
2. RS-01 a RS-10: 40 pts (4 c/u)
3. Calidad técnica: 10 pts
4. Entregables/documentación: 10 pts
5. Defensa individual: 10 pts
