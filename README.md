# SecureWallet — Billetera Electrónica Segura

Proyecto integrador de INF781 · Seguridad de Software.
Backend: NestJS + Passport-JWT | Frontend: React + Vite | BD: PostgreSQL

## Requisitos

- Node.js >= 20
- PostgreSQL >= 15
- npm >= 10

## Instalación

### 1. Clonar e instalar dependencias

```bash
# Backend
cd backend
cp .env.example .env   # Editar credenciales según tu PostgreSQL
npm install

# Frontend
cd ../frontend
cp .env.example .env
npm install
```

### 2. Base de datos

Crear la base de datos en PostgreSQL:

```sql
CREATE DATABASE securewallet;
```

El backend usa `synchronize: true` en desarrollo, por lo que las tablas se crean automáticamente al iniciar.

### 3. Seed (usuarios de prueba)

```bash
cd backend
npm run seed
```

Esto crea:

| Rol | Email | Password | Saldo inicial |
|---|---|---|---|
| ADMIN | admin@securewallet.com | Admin1234! | 10,000 Bs |
| USER | juan@example.com | UserPass1! | 5,000 Bs |
| USER | maria@example.com | UserPass2@ | 2,500 Bs |

> MFA está desactivado por defecto. Para probarlo, inicia sesión como cualquier usuario y haz `POST /api/v1/auth/mfa/enable`.

### 4. Ejecutar

```bash
# Terminal 1: Backend
cd backend
npm run start:dev   # http://localhost:3000

# Terminal 2: Frontend
cd frontend
npm run dev         # http://localhost:5173
```

## Variables de entorno

### backend/.env

```
NODE_ENV=development
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=securewallet
JWT_SECRET=super-secret-jwt-key-for-dev-only
JWT_ACCESS_EXPIRATION=15m
JWT_REFRESH_EXPIRATION=7d
FRONTEND_URL=http://localhost:5173
BCRYPT_ROUNDS=12
```

### frontend/.env

```
VITE_API_URL=http://localhost:3000/api/v1
```

## Almacenamiento de tokens

Los tokens se almacenan en `localStorage` del navegador.

**Riesgo:** localStorage es accesible desde cualquier JavaScript del mismo origen, lo que lo hace vulnerable a ataques XSS. Se eligió localStorage sobre cookies httpOnly porque el backend usa el esquema `Authorization: Bearer` (sin cookies), siguiendo el estándar JWT para SPA. Las mitigaciones incluyen:
- React escapa todo el contenido por defecto (sin `dangerouslySetInnerHTML`)
- Validación de entrada en frontend y backend
- Content Security Policy configurada

Para producción crítica, se recomienda usar httpOnly cookies + CSRF tokens, o un patrón BFF (Backend for Frontend).

## Endpoints API

| Método | Endpoint | Auth | Descripción |
|---|---|---|---|
| POST | /api/v1/auth/register | Público | Registro + CAPTCHA |
| POST | /api/v1/auth/login | Público | Login |
| POST | /api/v1/auth/mfa/verify | Público* | Verificar TOTP |
| POST | /api/v1/auth/refresh | Público* | Rotar refresh token |
| POST | /api/v1/auth/logout | USER | Cerrar sesión |
| POST | /api/v1/auth/mfa/enable | USER | Activar MFA + QR |
| POST | /api/v1/auth/mfa/disable | USER | Desactivar MFA |
| GET | /api/v1/me | USER | Perfil |
| GET | /api/v1/wallet | USER | Saldo |
| POST | /api/v1/wallet/topup | USER | Recargar |
| POST | /api/v1/transfers | USER | Crear transferencia |
| POST | /api/v1/transfers/:uuid/confirm | USER | Confirmar transferencia |
| GET | /api/v1/transactions | USER | Historial |
| GET | /api/v1/admin/users | ADMIN | Listar usuarios |
| PATCH | /api/v1/admin/users/:uuid/block | ADMIN | Bloquear/desbloquear |
| GET | /api/v1/admin/audit-logs | ADMIN | Bitácora |
| GET | /api/v1/captcha/challenge | Público | Obtener CAPTCHA |

## Características de seguridad implementadas

- **RS-01:** UUID públicos, validación de propiedad por usuario
- **RS-02:** RBAC (USER/ADMIN) forzado en servidor con RolesGuard
- **RS-03:** bcrypt cost >= 12, nunca se expone password_hash ni mfa_secret
- **RS-04:** TypeORM con parámetros enlazados, class-validator + whitelist
- **RS-05:** Transacciones con FOR UPDATE, Idempotency-Key obligatorio
- **RS-06:** CORS restringido, helmet, errores genéricos, .env.example
- **RS-07:** Access token 15min, refresh token con rotación + detección de reúso
- **RS-08:** Rate limit 5/min login, 10/min transfers, CAPTCHA en registro
- **RS-09:** Auditoría con IP, user-agent; solo ADMIN puede consultar
- **RS-10:** Sin innerHTML sin sanitizar, almacenamiento token justificado
