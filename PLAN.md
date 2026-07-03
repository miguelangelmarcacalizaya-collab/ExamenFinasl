# SecureWallet — Plan de Implementación

## Arquitectura Elegida
| Componente | Tecnología |
|---|---|
| Backend | NestJS (Node >= 20) + Passport-JWT |
| Frontend | React + Vite (SPA web) |
| BD | PostgreSQL + TypeORM |
| Auth | JWT access 15min + refresh token rotación |
| MFA | TOTP (otplib) + Google Authenticator |
| CAPTCHA | Propio: challenge matemático |
| Validación | class-validator + ValidationPipe whitelist |
| Rate limiting | @nestjs/throttler |

## Checklist Funcionales
- [x] RF-01: Registro + billetera automática
- [x] RF-02: Login + bloqueo 5 fallos
- [x] RF-03: MFA/TOTP + QR
- [x] RF-04: Perfil y saldo
- [x] RF-05: Recarga
- [x] RF-06: Transferencia
- [x] RF-07: Confirmación 2 pasos + TOTP >500
- [x] RF-08: Historial paginado
- [x] RF-09: Panel admin
- [x] RF-10: Logout server-side

## Checklist Seguridad
- [x] RS-01: UUID, IDOR protegido
- [x] RS-02: RBAC servidor
- [x] RS-03: bcrypt >=12, no exponer hash
- [x] RS-04: ORM parámetros + whitelist
- [x] RS-05: FOR UPDATE + Idempotency-Key
- [x] RS-06: CORS, helmet, .env
- [x] RS-07: Access 15min, refresh rotación
- [x] RS-08: Rate limit 5/min login, 10/min transfer
- [x] RS-09: Auditoría IP+UA, solo ADMIN
- [x] RS-10: Sin innerHTML, storage justificado (README.md documenta riesgos de localStorage)

## Orden
1. Backend completo (auth, MFA, wallet, transfers, historial, admin, auditoría)
2. Frontend React+Vite
3. Hardening final + entregables

## Estructura
### /backend
```
backend/
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   ├── common/ (guards, decorators, filters)
│   ├── auth/ (controller, service, dto, strategy)
│   ├── mfa/ (controller, service)
│   ├── users/ (service, entity)
│   ├── wallet/ (controller, service, entity)
│   ├── transfers/ (controller, service, dto)
│   ├── transactions/ (controller, service, entity)
│   ├── admin/ (controller, service)
│   ├── audit/ (service, entity)
│   ├── refresh-tokens/ (service, entity)
│   ├── captcha/ (controller, service, entity)
│   ├── transfer-confirmations/ (entity)
│   └── database/ (data-source, seed)
├── .env.example
└── package.json
```

### /frontend
```
frontend/
├── src/
│   ├── main.tsx, App.tsx
│   ├── api/client.ts
│   ├── context/AuthContext.tsx
│   ├── pages/ (Login, Register, Dashboard, Wallet, Transfer, Transactions, AdminUsers, AdminAuditLogs)
│   ├── components/ (Layout, ProtectedRoute, CaptchaChallenge, TOTPInput)
│   └── utils/storage.ts
├── index.html
└── vite.config.ts
```
