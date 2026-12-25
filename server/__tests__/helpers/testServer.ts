import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import type { Server } from 'http';
import type { AddressInfo } from 'net';

export interface TestServer {
  base: string;
  close: () => Promise<void>;
}

/**
 * Starts the API in-process on a free port with its own temporary database,
 * so `npm test` needs no running server and never touches leadguard.db.
 * The monitoring scheduler is not started.
 */
export async function startTestServer(): Promise<TestServer> {
  const dir = mkdtempSync(join(tmpdir(), 'leadguard-test-'));
  process.env.DATABASE_PATH = join(dir, 'test.db');

  const { createApp } = await import('../../app.js');
  const { closeDb } = await import('../../db/schema.js');

  const app = createApp();
  const server = await new Promise<Server>(resolve => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address() as AddressInfo;

  return {
    base: `http://127.0.0.1:${port}/api`,
    close: async () => {
      await new Promise<void>(resolve => server.close(() => resolve()));
      closeDb();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

export function makeRequester(getBase: () => string) {
  return async function req(path: string, options?: RequestInit) {
    const res = await fetch(`${getBase()}${path}`, {
      headers: { 'Content-Type': 'application/json', ...options?.headers },
      ...options,
    });
    return { status: res.status, body: await res.json().catch(() => null) };
  };
}
