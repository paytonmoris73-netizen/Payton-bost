import { WebSocketServer, type WebSocket } from 'ws';
import type { ClientMessage } from '@splashdown/shared';
import { GameRoom } from './gameRoom';

const PORT = Number(process.env.PORT ?? 8787);
const room = new GameRoom();
const sessionIdByWs = new WeakMap<WebSocket, string>();

const wss = new WebSocketServer({ port: PORT });

wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    let msg: ClientMessage;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    const existingId = sessionIdByWs.get(ws);
    if (!existingId) {
      if (msg.type !== 'join') return;
      const id = room.handleJoin(ws, msg);
      sessionIdByWs.set(ws, id);
      return;
    }
    room.handleMessage(existingId, msg);
  });

  ws.on('close', () => {
    const id = sessionIdByWs.get(ws);
    if (id) room.handleDisconnect(id);
  });

  ws.on('error', () => {
    const id = sessionIdByWs.get(ws);
    if (id) room.handleDisconnect(id);
  });
});

console.log(`[splashdown] WebSocket server listening on ws://localhost:${PORT}`);
