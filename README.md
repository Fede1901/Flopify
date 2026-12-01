# Ondas — Final Programación III

App web tipo Spotify: catálogo de canciones, playlists y reproductor simulado.

## Tecnologías
- **Backend:** Node.js, Express, TypeScript, TypeORM, MongoDB, Zod (validaciones)
- **Frontend:** React 18, Vite, TypeScript
- **Tests:** Jest + ts-jest (unit), Playwright (e2e)

## Instalación
```bash
npm run install:all        # instala raíz, backend y frontend
npm run db                 # MongoDB con Docker (o usá tu Mongo local)
npm run seed               # carga canciones de ejemplo
npm run dev:back           # API en http://localhost:3000
npm run dev:front          # App en http://localhost:5173
```
Variables en `backend/.env` (ver `.env.example`).

## Autenticación y roles
Registro e inicio de sesión con email + contraseña (hash con bcrypt, sesión con JWT de 7 días enviado como `Authorization: Bearer`).
Cada usuario ve y gestiona solo sus propias playlists. El registro crea usuarios con rol `user`; solo `admin` puede crear, editar,
desactivar, reactivar y eliminar canciones.

Usuarios del seed: `admin@ondas.com / admin123` (admin) y `demo@ondas.com / demo123` (user).

## Endpoints
Todos requieren token salvo `/auth/register` y `/auth/login`.

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/auth/register` | Crea cuenta `{ nombre, email, password }` |
| POST | `/auth/login` | Devuelve `{ token, user }` |
| GET | `/auth/me` | Usuario de la sesión |
| GET | `/songs?artist=&title=` | Lista canciones activas (filtros opcionales) |
| POST | `/songs` | Crea canción (admin) |
| PUT | `/songs/:id` | Edita canción (admin) |
| DELETE | `/songs/:id` | Baja lógica (admin) |
| GET | `/songs?inactive=true` | Lista desactivadas (admin) |
| POST | `/songs/:id/restore` | Reactiva (admin) |
| DELETE | `/songs/:id/permanent` | Elimina definitivamente una desactivada (admin) |
| GET | `/playlists` | Lista playlists con sus canciones |
| POST | `/playlists` | Crea playlist `{ nombre }` |
| PUT | `/playlists/:id` | Renombra playlist |
| POST | `/playlists/:id/songs` | Agrega canción `{ songId }` |
| DELETE | `/playlists/:id/songs/:songId` | Quita canción |
| DELETE | `/playlists/:id` | Elimina playlist |

## Testing
```bash
npm run test:unit          # Jest (backend, DB falsa en memoria)
npx playwright install chromium   # solo la primera vez
npm run test:e2e           # requiere Mongo + seed
```
