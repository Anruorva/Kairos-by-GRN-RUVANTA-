# Kairos ✦ | GRN RUVANTA®

> **“Time with intention.”**  
> Web App PWA editorial interactiva y responsiva construida con **React + Vite + Tailwind CSS** bajo el sistema visual **GRN RUVANTA®**.

---

## Identidad Visual

Los tokens cromáticos viven en [`src/styles/tokens.css`](src/styles/tokens.css):

| Token | Valor | Uso |
| --- | --- | --- |
| `--bg-canvas` | `#F6F4EC` | Papel Crema Editorial |
| `--bg-card` | `#FFFFFF` | Blanco Puro |
| `--brand-primary` | `#1554D6` | Azul Ruvanta |
| `--brand-secondary` | `#0B1E42` | Azul Marino Profundo |
| `--text-main` | `#1C1B18` | Carbón Tipográfico |
| `--accent-gold` | `#E5A93C` | Dorado Destello (`✦`, prioridades y logros) |

Tipografías cargadas desde Google Fonts: **Montserrat (700)**, **Inter (400/500)** y **Playfair Display (700)**.

---

## Vistas y Arquitectura

- **`src/views/CalendarView.jsx`** — Calendario mensual interactivo con banner editorial editable y panel lateral **“Hoy”** (lista de tareas + dial Pomodoro `25:00`).
- **`src/views/WeekView.jsx`** — Agenda semanal tipo cuaderno con números editoriales grandes, casillas interactivas, etiquetas pill, filtros y anillo de progreso semanal.
- **`src/views/BoardView.jsx`** — Tablero de notas arrastrables (*drag & drop* con soporte táctil y escritorio) y selector de 3 fondos: **Crema Editorial**, **Cuadrícula Técnica** y **Corcho Clásico**.
- **`src/views/FocusView.jsx`** — Estudio de enfoque con cronómetro Pomodoro en grande, campana opcional y tarjeta de tarea activa.
- **`src/services/storage.js`** — Capa de persistencia aislada en `localStorage` (con respaldo/restauración JSON) diseñada para migrar fácilmente a **Firebase** o **Supabase**.

---

## Desarrollo Local

```bash
npm install
npm run dev
```

Compilación de producción:

```bash
npm run build
npm run preview
```

---

## Despliegue en GitHub Pages y PWA

1. `vite.config.js` está configurado con `base: '/Kairos-by-GRN-RUVANTA-/'`.
2. `.github/workflows/deploy.yml` compila y publica automáticamente `dist/` en cada `push` a `main`.
3. En GitHub, ve a **Settings → Pages → Build and deployment → Source** y selecciona **GitHub Actions**.
4. `public/manifest.json` y `public/sw.js` usan rutas relativas (`./`) para instalación PWA en escritorio (sidebar lateral) y móvil (barra de navegación inferior).
