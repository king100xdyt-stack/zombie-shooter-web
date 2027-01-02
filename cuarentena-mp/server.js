<script>
(()=>{
 const q = new URLSearchParams(location.search);
 if (!q.get('mp')) return; // solo se activa si abres con ?mp=1
 const WS_URL = q.get('ws') || 'ws://localhost:8080';
 const ROOM = q.get('room') || 'SALA1';
 const peers = {};
 let myId = null, lastSend = 0;
 const ws = new WebSocket(WS_URL);

 ws.onopen = () => ws.send(JSON.stringify({
  type: 'join', room: ROOM,
  name: (save.user && save.user.n) || 'Jugador',
  c: save.eq.c, w: save.eq.w, pet: save.eq.pet || 'dron_mk1'
 }));

 ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.type === 'welcome') { myId = m.id; Object.assign(peers, m.players); delete peers[myId]; }
  if (m.type === 'player_join' && m.player.id !== myId) peers[m.player.id] = m.player;
  if (m.type === 'state' && m.player.id !== myId) peers[m.player.id] = m.player;
  if (m.type === 'player_left') delete peers[m.id];
  if (m.type === 'shoot' && m.id !== myId && typeof bullets !== 'undefined') {
   const spd = (WEAPONS[m.w] && WEAPONS[m.w].spd) || 900;
   bullets.push({ x: m.x, y: m.y, vx: Math.cos(m.a)*spd, vy: Math.sin(m.a)*spd, dmg: 0, pierce: 0, life: .6, hit: new Set(), remote: true });
  }
 };

 const origDrawWorld = drawWorld;
 drawWorld = function() {
  origDrawWorld();
  const now = performance.now();
  if (p && ws.readyState === 1 && now - lastSend > 50) {
   lastSend = now;
   ws.send(JSON.stringify({
    type: 'state', x: p.x, y: p.y, a: p.a, hp: p.hp, sh: p.sh,
    c: save.eq.c, w: wk(), pet: save.eq.pet || 'dron_mk1'
   }));
  }
  for (const id in peers) {
   const op = peers[id];
   drawPlayer({ x: op.x, y: op.y, a: op.a, kick: 0 });
   text(op.name, op.x, op.y - 26, 12, '#ffd23f', 'center');
  }
 };
})();
</script>
