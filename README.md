# MIT'S Online

Juego táctico por turnos de núcleos Esfera.

## Arquitectura actual

- `index.html` es la entrada principal y toma como base la interfaz táctica del HTML de referencia.
- `game-rules.js` contiene reglas reutilizables de dados, daño, pasivas y derrota.
- `online-room-lifecycle.js` contiene reglas puras para presencia, desconexión y estados de sala.
- `mit-procedural-renderer.js` proporciona los diseños Canvas de los ocho MITs.
- `mits-reference-bridge.js` conecta las interfaces que espera el index con los módulos del repositorio y traduce el formato de sala heredado al esquema Firebase vigente.

## Firebase

El index usa el SDK Firebase Compat porque así está construido el HTML de referencia. El puente convierte internamente las rutas `mits_rooms/{codigo}` a `rooms/{codigo}`, además de traducir `hostId/guestId` a `hostUid/guestUid` y añadir caducidad y presencia.

**No sustituyas las reglas de Firebase por reglas abiertas.** Se conserva `database.rules.json`; este rediseño no requiere crear una raíz `mits_rooms` ni cambiar las reglas manualmente. El proyecto se configura automáticamente desde `firebase-auto-config.js` usando el mismo proyecto `mit-s-online` que utilizaba la versión anterior. El juego inicia sesión anónima por sí solo; no se debe pegar JSON ni crear una configuración adicional. Si Firebase o la conexión fallan, el juego cambia al modo local/IA y muestra el motivo en el panel de estado.

## Validación

Ejecuta:

```bash
npm install
npm test
```

Las pruebas cubren reglas, ciclo de salas, orden de carga del index, adaptadores, rutas protegidas y traducción de estados. Los tests no sustituyen una prueba real de dos navegadores conectados a Firebase.
