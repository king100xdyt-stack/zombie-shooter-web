const http = require('http');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 8080;
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Cuarentena MP OK');
});

const wss = new WebSocketServer({ server });
const rooms = new Map();

function broadcast(roomId, payload, exceptWs = null) {
  const room = rooms.get(roomId);
  if (!room) return;
  const msg = JSON.stringify(payload);
  for (const client of room.clients) {
    if (client !== exceptWs && client.readyState === 1) client.send(msg);
  }
}

wss.on('connection', (ws) => {
  let currentRoom = null;
  let playerId = 'p_' + Math.random().toString(36).slice(2, 8);

  ws.on('message', (raw) => {
    let data;
    try { data = JSON.parse(raw); } catch { return; }

    if (data.type === 'join') {
      currentRoom = String(data.room || 'SALA1').toUpperCase().slice(0, 12);
      if (!rooms.has(currentRoom)) {
        rooms.set(currentRoom, { clients: new Set(), players: {} });
      }
      const room = rooms.get(currentRoom);
      room.clients.add(ws);
      room.players[playerId] = {
        id: playerId,
        name: String(data.name || 'Jugador').slice(0, 14),
        x: 480, y: 300, a: 0, hp: 100, sh: 50,
        c: data.c || 'soldier', w: data.w || 'pistol',
        pet: data.pet || 'dron_mk1', emote: null
      };
      ws.send(JSON.stringify({ type: 'welcome', id: playerId, players: room.players }));
      broadcast(currentRoom, { type: 'player_join', player: room.players[playerId] }, ws);
    }

    if (!currentRoom) return;
    const room = rooms.get(currentRoom);
    const me = room && room.players[playerId];
    if (!me) return;

    if (data.type === 'state') {
      me.x = Number(data.x) || me.x;
      me.y = Number(data.y) || me.y;
      me.a = Number(data.a) || 0;
      me.hp = Number(data.hp) ?? me.hp;
      me.sh = Number(data.sh) ?? me.sh;
      me.c = data.c || me.c;
      me.w = data.w || me.w;
      me.pet = data.pet || me.pet;
      broadcast(currentRoom, { type: 'state', player: me }, ws);
    }

    if (data.type === 'shoot') {
      broadcast(currentRoom, { type: 'shoot', id: playerId, x: data.x, y: data.y, a: data.a, w: data.w }, ws);
    }

    if (data.type === 'emote') {
      me.emote = data.emote || null;
      broadcast(currentRoom, { type: 'emote', id: playerId, emote: me.emote }, ws);
    }
  });

  ws.on('close', () => {
    if (!currentRoom) return;
    const room = rooms.get(currentRoom);
    if (!room) return;
    room.clients.delete(ws);
    delete room.players[playerId];
    broadcast(currentRoom, { type: 'player_left', id: playerId });
    if (room.clients.size === 0) rooms.delete(currentRoom);
  });
});

server.listen(PORT, () => console.log('Servidor MP en :' + PORT));
