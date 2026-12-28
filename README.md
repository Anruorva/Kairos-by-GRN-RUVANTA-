# Kairos ✦ | GRN RUVANTA®

> **“Time with intention.”**  
> Web App PWA editorial, táctil y responsiva construida con **React + Vite + Tailwind CSS + Framer Motion** bajo el sistema visual **GRN RUVANTA®**.

---

## Identidad Visual y Sistema de Motion

- **Colores ([`src/styles/tokens.css`](src/styles/tokens.css)):** `#F6F4EC` (Papel Crema), `#FFFFFF` (Blanco Puro), `#1554D6` (Azul Ruvanta), `#0B1E42` (Azul Marino Profundo), `#1C1B18` (Carbón Tipográfico) y `#E5A93C` (Dorado Destello `✦`).
- **Tipografías:** `Montserrat` (700), `Inter` (400/500) y `Playfair Display` (700).
- **Motion de alta precisión ([`src/styles/motion.css`](src/styles/motion.css) + [`src/lib/motion.js`](src/lib/motion.js)):** Curvas editoriales controladas (160–420 ms), soporte automático a `prefers-reduced-motion: reduce` y selector en Ajustes (`Editorial suave`, `Táctil completo`, `Reducido`).

---

## Modelo Único y Vistas Táctiles

- **Fuente única de verdad ([`src/lib/planner.ts`](src/lib/planner.ts) + [`src/services/storage.js`](src/services/storage.js)):** Un solo esquema `PlannerItem` compartido entre las 4 vistas con regla estricta de **máximo 1 nota fijada por día**, detección automática de enlaces **Teams / Google Meet / Zoom**, margen de preparación (`prepMinutes`), conversión **Notas → Tareas** en 1 clic, respaldo/importación JSON e interfaces listas para Firebase/Supabase y Microsoft Graph/Google Calendar.
- **Calendar ([`src/views/CalendarView.jsx`](src/views/CalendarView.jsx)):** Deshoje mensual táctil (`TearSheet`), **Zoom de día bajo cristal (`DayZoom`)** con transición *shared-element*, anclaje con micro-pop dorado, panel **Hoy** con anillo de progreso animado y **Cierre del Día** en `Playfair Display`.
- **Week ([`src/views/WeekView.jsx`](src/views/WeekView.jsx)):** Cuaderno semanal con *drag & drop* entre días (elevación, *ghost* de destino y reordenamiento `layout`), reprogramación directa táctil y checks con trazo SVG + destello `✦`.
- **Pinboard ([`src/views/BoardView.jsx`](src/views/BoardView.jsx)):** Filtros por estado y proyecto, superficies con crossfade sin parpadeos (**Crema Editorial**, **Cuadrícula Técnica**, **Corcho Clásico**) y detalle en modal editorial.
- **Focus ([`src/views/FocusView.jsx`](src/views/FocusView.jsx)):** Dial giratorio interactivo **1–60 min** (arrastre o flechas), pulso sutil activo, persistencia ante recargas (`endsAt` en `localStorage`) e historial de las **últimas 3 sesiones**.

---

## Atajos de Teclado y PWA

- `N`: Nuevo registro (nota, tarea o reunión)
- `/` o `Ctrl/Cmd + K`: Paleta de comandos y búsqueda instantánea
- `←` / `→`: Deshojar mes (Calendar), cambiar semana (Week) o ajustar minutos en el dial (Focus)

```bash
npm install
npm run dev
npm run build
```

Despliegue automático en GitHub Pages mediante [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) con `base: '/Kairos-by-GRN-RUVANTA-/'` en [`vite.config.js`](vite.config.js) y rutas relativas (`./`) en [`public/manifest.json`](public/manifest.json).
