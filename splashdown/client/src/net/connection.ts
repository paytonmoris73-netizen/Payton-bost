import type { ClientMessage, ServerMessage } from '@splashdown/shared';
import { usePerfStore } from '../state/perfStore';

type Listener = (msg: ServerMessage) => void;

const PING_INTERVAL_MS = 2000;

const WS_URL = import.meta.env.VITE_WS_URL ?? `ws://${location.hostname}:8787`;

/**
 * Thin typed WebSocket client with auto-reconnect. The server is the only
 * source of truth for ammo, damage and unlocks — this just ships intents
 * (fire/reload/move) up and applies the authoritative events that come back.
 */
export class GameConnection {
  private socket: WebSocket | null = null;
  private listeners = new Set<Listener>();
  private connectListeners = new Set<(connected: boolean) => void>();
  private reconnectDelay = 500;
  private shouldReconnect = true;
  private sendQueue: ClientMessage[] = [];
  private pingTimer: number | null = null;

  connect() {
    this.shouldReconnect = true;
    this.open();
  }

  private open() {
    const socket = new WebSocket(WS_URL);
    this.socket = socket;

    socket.addEventListener('open', () => {
      this.reconnectDelay = 500;
      this.connectListeners.forEach((l) => l(true));
      for (const msg of this.sendQueue) socket.send(JSON.stringify(msg));
      this.sendQueue = [];
      this.pingTimer = window.setInterval(() => this.send({ type: 'ping', t: performance.now() }), PING_INTERVAL_MS);
    });

    socket.addEventListener('message', (event) => {
      try {
        const msg = JSON.parse(event.data) as ServerMessage;
        if (msg.type === 'pong') {
          usePerfStore.getState().setLatencyMs(performance.now() - msg.t);
        }
        this.listeners.forEach((l) => l(msg));
      } catch {
        // ignore malformed frames
      }
    });

    socket.addEventListener('close', () => {
      this.connectListeners.forEach((l) => l(false));
      if (this.pingTimer !== null) {
        window.clearInterval(this.pingTimer);
        this.pingTimer = null;
      }
      if (this.shouldReconnect) {
        setTimeout(() => this.open(), this.reconnectDelay);
        this.reconnectDelay = Math.min(this.reconnectDelay * 1.6, 6000);
      }
    });

    socket.addEventListener('error', () => socket.close());
  }

  disconnect() {
    this.shouldReconnect = false;
    if (this.pingTimer !== null) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    this.socket?.close();
  }

  send(msg: ClientMessage) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(msg));
    } else {
      this.sendQueue.push(msg);
    }
  }

  onMessage(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  onConnectionChange(listener: (connected: boolean) => void): () => void {
    this.connectListeners.add(listener);
    return () => this.connectListeners.delete(listener);
  }
}

export const gameConnection = new GameConnection();
