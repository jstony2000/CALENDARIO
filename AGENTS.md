# AGENTS.md — CALENDARIO (Nomina Stellantis PRO)

## Idioma y comunicación
- Responder siempre en **español** en explicaciones, planes y resúmenes, salvo que el usuario pida otro idioma.

## Descripción y stack
Aplicación web PWA de calendario y control de jornada/nómina (`nomina-stellantis-pro`).
- **Stack:** React 19, TypeScript ~5.8, Vite 6, Tailwind CSS 4, Firebase 12, `vite-plugin-pwa`, Vitest 5.
- **Node:** Node 22/24 (`npm`).

## Comandos habituales
- Instalar dependencias: `npm ci` (o `npm install`).
- Desarrollo local: `npm run dev` (puerto `3000`).
- Comprobación de tipos: `npm run lint` (`tsc --noEmit`).
- Tests: `npm test` (`vitest run`).
- Build de producción: `npm run build` (`vite build`).

## CI/CD y despliegue
- Cada `push` a `main` dispara `.github/workflows/deploy.yml` (Node 24, `npm install`, `npm run lint`, `npm run build` y despliegue de `./dist` a **GitHub Pages**).
- Antes de fusionar cambios de código a `main`, verificar siempre `npm run lint`, `npm test` y `npm run build`.

## Estructura clave
- `src/App.tsx`, `src/main.tsx` — Entrada y layout principal.
- `src/context/AppContext.tsx`, `src/context/AuthContext.tsx` — Estado global y autenticación.
- `src/lib/constants.ts`, `src/lib/constants.test.ts` — Constantes, cálculos y tests unitarios.
- `src/lib/firebase.ts`, `src/lib/appUpdater.ts`, `src/lib/utils.ts` — Firebase, actualizador PWA y utilidades.
- `src/components/` — Modales y vistas (`Calendar.tsx`, `SummaryPanel.tsx`, `MiniStats.tsx`, `ConfigModal.tsx`, `ExtraHoursModal.tsx`, etc.).
- `firestore.rules` — Reglas de seguridad de Firestore.

## Seguridad
- Este repositorio es **público**. Nunca subir archivos `.env` ni claves reales (`GEMINI_API_KEY`, etc.). Usar `.env.example` como referencia y configurar secretos en Antigravity (*Network secrets* / *Environment variables*).
