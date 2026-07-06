# SecureWallet — Manual de Usuario y Flujo de Prueba

## Requisitos previos

- Backend corriendo en `http://localhost:3000`
- Frontend corriendo en `http://localhost:5173`
- Seed ejecutado (usuarios demo cargados en BD)
- PostgreSQL conectado

---

## 1. Registro de nuevo usuario (RF-01)

**En el navegador:** `http://localhost:5173/register`

1. Llenar formulario:
   - Full Name: `Carlos López`
   - CI: `8888888`
   - Email: `carlos@example.com`
   - Phone: `71234567`
   - Password: `MyStr0ng!Pass` (debe tener ≥10 chars, mayúscula, minúscula, dígito y símbolo)
2. Resolver el **captcha matemático** que aparece (ej: "What is 23 + 19?")
3. Click "Register"

**Debe pasar:**
- Se crea el usuario en BD
- Se crea automáticamente una billetera con saldo **0.00 Bs**
- Redirige al login con mensaje "Account created!"
- Si la contraseña no cumple la política → error 400 con mensaje
- Si el captcha está mal → error "Invalid captcha answer"

---

## 2. Inicio de sesión sin MFA (RF-02)

**En el navegador:** `http://localhost:5173/login`

1. Email: `juan@example.com`
2. Password: `UserPass1!`
3. Click "Login"

**Debe pasar:**
- Redirige al Dashboard con nombre "Juan Pérez", balance 5000 Bs
- Entra directo (sin pedir TOTP porque MFA está desactivado por defecto)

---

## 3. Inicio de sesión — bloqueo por intentos fallidos (RF-02 + RS-08)

**Desde Postman/curl (o con el navegador):**

1. Hacer login 5 veces seguidas con contraseña incorrecta:
```
POST /api/v1/auth/login
Body: {"email": "juan@example.com", "password": "wrongpass"}
```
2. En el 5to intento → la cuenta queda bloqueada 15 min
3. En el 6to intento (si es rápido) → además responde **429 Too Many Requests**
4. Respuesta: `"Account blocked. Try again in 15 min"`

**Para desbloquear:** El ADMIN puede desbloquear desde el panel admin.

---

## 4. Inicio de sesión con MFA (RF-03)

### 4.1 Activar MFA
1. Login como `juan@example.com` / `UserPass1!`
2. En el Dashboard, click "Enable MFA"
3. Aparece un **código QR**
4. Escanear con **Google Authenticator** (app en el celular)
5. El usuario queda con MFA activado

### 4.2 Login con MFA
1. Cerrar sesión
2. Login otra vez: `juan@example.com` / `UserPass1!`
3. **Debe pasar:** Aparece un campo para ingresar código TOTP de 6 dígitos
4. Abrir Google Authenticator, leer el código, ingresarlo
5. Click "Verify TOTP" → redirige al Dashboard

---

## 5. Consultar perfil y saldo (RF-04)

**Endpoints:**
- `GET /api/v1/me` → datos del usuario (NUNCA retorna password_hash ni mfa_secret)
- `GET /api/v1/wallet` → UUID público y balance

**Desde el Dashboard:**
- Se ve el nombre, email, rol y balance
- Si eres ADMIN, ves el enlace "Admin" en la barra de navegación

---

## 6. Recarga de saldo (RF-05)

**En el navegador:** ir a "Wallet" en el menú

1. Ingresar monto: `500`
2. Click "Top Up"

**Debe pasar:**
- El balance se incrementa (ej: de 5000 a 5500 Bs)
- Se crea un movimiento en el historial de tipo **RECARGA**
- Queda registrado en la bitácora de auditoría con IP y user-agent

---

## 7. Transferencia entre usuarios (RF-06 + RF-07)

**En el navegador:** ir a "Transfer" en el menú

### 7.1 Crear transferencia (monto ≤ 500 Bs)
1. Recipient: `maria@example.com` (o `70123457` — acepta email o teléfono)
2. Amount: `200`
3. Description: `Pago almuerzo`
4. Click "Review Transfer"

**Debe pasar:**
- Muestra pantalla de confirmación con el nombre del destinatario: "María García"
- Como monto ≤ 500, **no pide TOTP**
- Click "Confirm" → la transferencia se ejecuta
- El saldo del remitente disminuye 200 Bs
- El saldo del destinatario aumenta 200 Bs

### 7.2 Crear transferencia (monto > 500 Bs) — requiere TOTP
1. Recipient: `maria@example.com`
2. Amount: `750`
3. Click "Review Transfer"

**Debe pasar:**
- Muestra confirmación con nombre y monto
- **Sí pide TOTP** (campo de 6 dígitos)
- Sin TOTP válido → error "TOTP required for transfers > 500 Bs"
- Con TOTP correcto → transferencia completada

### 7.3 Prueba de Idempotency-Key (RS-05)
Desde Postman, enviar dos veces la misma petición con el mismo header:
```
POST /api/v1/transfers
Idempotency-Key: 9f1c2a7e-55b4-4d2c-a1f0-3c8e7d6b1a90
Body: {"destinatario": "maria@example.com", "monto": 100}
```
**Debe pasar:** La segunda petición responde "Transfer already processed" y **no descuenta saldo dos veces**.

### 7.4 Transferencias inválidas
- **Monto mínimo:** menos de 1.00 Bs → error
- **Monto máximo:** más de 5000.00 Bs → error
- **Self-transfer:** enviarse a uno mismo → "Cannot transfer to yourself"
- **Destinatario inexistente:** "Recipient not found"
- **Saldo insuficiente:** "Insufficient balance"
- **Sin Idempotency-Key:** error 400

---

## 8. Historial de movimientos (RF-08)

**En el navegador:** ir a "History" en el menú

**Debe mostrar:**
- Tabla con: Fecha, Tipo (RECARGA/ENVIO/RECEPCION), Monto, Contraparte, Balance resultante, Descripción
- Paginación (Prev/Next)
- Filtro por tipo (select dropdown)

---

## 9. Panel de Administrador (RF-09)

**Login como admin:** `admin@securewallet.com` / `Admin1234!`

**En el menú aparece "Admin"** (solo para rol ADMIN)

### 9.1 Listar usuarios
- `GET /api/v1/admin/users` → tabla con todos los usuarios
- Muestra: nombre, email, CI, teléfono, rol, MFA activo, estado de bloqueo

### 9.2 Bloquear/desbloquear usuario
- Click "Block" en un usuario → queda bloqueado
- Click "Unblock" → se desbloquea y se resetean los intentos fallidos

### 9.3 Ver bitácora de auditoría
- Click "View Audit Logs" o `GET /api/v1/admin/audit-logs`
- **Debe mostrar:** Fecha, Acción (LOGIN_SUCCESS, LOGIN_FAILED, MFA_ENABLED, TOPUP, TRANSFER, etc.), Email del usuario, Detalles, **IP**, **User-Agent**
- Solo ADMIN puede acceder

### 9.4 Prueba de autorización (RS-02)
**Desde Postman con token de usuario normal:**
```
GET /api/v1/admin/users
Authorization: Bearer <token_de_juan>
```
**Debe responder:** `403 Forbidden` — "Insufficient permissions"

---

## 10. Cierre de sesión (RF-10)

Click "Logout" en la barra de navegación.

**Debe pasar:**
- Se llama a `POST /api/v1/auth/logout`
- El servidor revoca **todos** los refresh tokens del usuario en BD
- Se borran los tokens del localStorage
- Redirige al login

**Prueba:** Usar un refresh token después del logout → debe responder 401.

---

## 11. Refresh token con rotación (RS-07)

**Prueba desde Postman:**

1. Login → obtener `refreshToken = A`
2. `POST /api/v1/auth/refresh` con token A → obtienes `refreshToken = B`
3. `POST /api/v1/auth/refresh` con token A otra vez (reutilización)
4. **Debe responder:** `"Refresh token reuse detected — all family tokens revoked"`
5. Ahora B también está revocado (pertenece a la misma familia)
6. Intentar con B → `"Refresh token revoked"`

---

## 12. IDOR / BOLA (RS-01)

**Desde Postman con token de juan:**
- `GET /api/v1/wallet` → devuelve la billetera de juan
- No hay endpoint que acepte UUID de billetera ajena como parámetro
- Si se intenta acceder a una confirmación de transferencia que no pertenece al usuario → `404 Not Found`

---

## 13. Prueba de Mass Assignment (RS-04)

**Desde Postman, intentar registrarse con rol ADMIN:**
```
POST /api/v1/auth/register
Body: { "fullName": "Hacker", "ci": "0000000", "email": "hack@test.com", "phone": "70000000", "password": "HackPass1!", "captchaId": "...", "captchaAnswer": "...", "role": "ADMIN" }
```
**Debe responder:** `400 Bad Request` — property `role` should not exist (whitelist lo rechaza)

---

## 14. Resumen de seguridad verificable

| # | Control | Cómo probarlo |
|---|---|---|
| RS-01 | UUID, IDOR | Wallet propia, no parámetros de otro usuario |
| RS-02 | RBAC | Admin endpoints con token USER → 403 |
| RS-03 | bcrypt, no exponer hash | GET /me no devuelve password_hash ni mfa_secret |
| RS-04 | ORM + whitelist | Enviar campo extra en body → 400 |
| RS-05 | FOR UPDATE + Idempotency | Dos peticiones con misma key no duplican |
| RS-06 | CORS, helmet, .env | Helmet headers, solo origen frontend permitido |
| RS-07 | Refresh rotación | Reusar token ya rotado → revoca familia |
| RS-08 | Rate limit + CAPTCHA | 6 login rápidos → 429 + captcha en registro |
| RS-09 | Auditoría IP+UA, solo ADMIN | GET /admin/audit-logs con USER → 403 |
| RS-10 | Sin innerHTML + storage doc | Revisar código: no dangerouslySetInnerHTML |
