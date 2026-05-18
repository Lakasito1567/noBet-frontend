# 🎰 NoBet — Frontend

> Plataforma de casino online con dinero virtual. Sin riesgo real, con toda la emoción.

![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-06B6D4?style=flat-square&logo=tailwindcss)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=flat-square&logo=vite)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4-010101?style=flat-square&logo=socketdotio)

---

## Vista General

NoBet es una aplicación web de casino con dinero virtual que incluye tres juegos completamente funcionales, sistema de autenticación, ranking global y sistema de amigos.

| Módulo | Descripción |
|--------|-------------|
| **Ruleta** | Ruleta europea en tiempo real compartida entre todos los jugadores vía WebSocket |
| **Blackjack** | Blackjack clásico contra el crupier con reglas estándar |
| **Dados** | Apuesta over/under con multiplicadores variables y auto-bet |
| **Amigos** | Sistema de solicitudes, ranking de amigos y leaderboard global |

---

## Instalación y Arranque

### Requisitos previos
- Node.js 18+
- npm o yarn
- El backend de NoBet corriendo (ver [nobet-backend](../nobet-backend))

### Pasos

```bash
# 1. Clonar el repositorio
git clone https://github.com/tu-usuario/nobet-frontend.git
cd nobet-frontend

# 2. Instalar dependencias
npm install

# 3. Configurar variables de entorno
cp .env.example .env
# Editar .env con la URL de tu backend

# 4. Arrancar en desarrollo
npm run dev
```

La aplicación estará disponible en `http://localhost:5173`

### Variables de entorno

```env
VITE_API_URL=http://localhost:3000
VITE_SOCKET_URL=http://localhost:3000
```

---

## Docker

```bash
# Arrancar solo el frontend en Docker
docker build -t nobet-frontend .
docker run -p 5173:5173 nobet-frontend

# O usar Docker Compose desde la raíz del monorepo
docker compose up frontend
```

---

## Estructura del Proyecto

```
src/
├── api/
│   ├── axios.ts          # Instancia de Axios con interceptor de token JWT
│   └── socket.ts         # Instancia compartida de Socket.IO
├── components/
│   ├── Roulette.tsx       # Ruleta en tiempo real con WebSocket
│   ├── Blackjack.tsx      # Blackjack contra el crupier
│   └── Dice.tsx           # Dados con track visual y auto-bet
├── App.tsx                # Router principal, auth, leaderboard y sistema de amigos
├── App.css
└── main.tsx
```

---

## Módulos

### Ruleta
- Sincronización en tiempo real con todos los jugadores mediante **Socket.IO**
- Ciclo de juego automático gestionado por el servidor: `BETTING (15s) → SPINNING (5s) → PAYING (3s)`
- Tablero europeo con apuestas a número pleno, color (rojo/negro), docenas y columnas
- Rueda SVG animada con rotación calculada según el número ganador del servidor
- Patrón de `useRef` para evitar *stale closures* en los listeners de WebSocket

### Blackjack
- Modal de apuesta con balance visible, botones de apuesta rápida y validación en tiempo real
- Visualización de cartas con palos Unicode y animaciones hover
- Soporte para blackjack natural (21 en dos cartas), bust y empate técnico
- Botón *New Hand* al terminar la partida para reiniciar sin salir del juego

### Dados
- Track visual con zona ganadora, línea de target y **marcador animado del resultado**
- Botones de selección de lado ganador (Under / Over) con probabilidad y multiplicador visibles
- Botones de apuesta rápida: `½`, `2×` y presets de valor fijo
- Auto-bet con intervalo de 1.2 segundos y detención automática por balance insuficiente
- Panel de estadísticas en vivo: profit, wins, losses, wagered y barra de win rate

---

## Autenticación

La autenticación se gestiona mediante **JWT**. El token se almacena en `localStorage` y se adjunta automáticamente a todas las peticiones HTTP mediante un interceptor de Axios:

```typescript
// api/axios.ts
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
```

El balance del usuario se re-sincroniza automáticamente con el backend cada vez que la ventana recupera el foco (`window.addEventListener('focus', syncBalance)`), garantizando consistencia entre pestañas.

---

## Stack Tecnológico

| Tecnología | Versión | Uso |
|------------|---------|-----|
| React | 18 | Framework UI |
| TypeScript | 5 | Tipado estático |
| Tailwind CSS | 3 | Estilos utility-first |
| Vite | 5 | Bundler y dev server |
| Socket.IO Client | 4 | WebSocket para ruleta |
| Axios | 1 | Cliente HTTP |

---

## Licencia

MIT — Proyecto académico (TFG) · 2025/2026
