# La Cabra contra el Gorila

Juego de tenis en 3D para el teléfono. Se juega solo o de a dos, cada uno en su teléfono.

- Jugar: https://rojasjulio45.github.io/cabra/
- `js/partido.js` y `js/fisica.js`: reglas y pelota. `js/duelo.js`: partido de a dos. `js/red.js`: conexión entre teléfonos.
- `musica/cumbia.py`: con esto se hizo la cumbia, que es original.
- Conexión directa con [PeerJS](https://peerjs.com) (licencia MIT, en `js/otros`) y, de respaldo, los servicios públicos de mensajes de EMQX, HiveMQ y shiftr.io. Solo viajan los golpes del partido: ni nombres ni datos personales.
