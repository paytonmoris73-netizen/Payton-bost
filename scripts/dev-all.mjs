// Starts the API server and the Vite frontend together, on Windows, macOS and Linux.
// (`npm run a & npm run b` runs one after the other in Windows Command Prompt,
// so the frontend never started there.)
import { spawn, spawnSync } from 'node:child_process';

const isWindows = process.platform === 'win32';
const npm = isWindows ? 'npm.cmd' : 'npm';
const children = [];
let stopping = false;

function start(name, script) {
  // On macOS/Linux each child gets its own process group so stopping it also
  // stops the server it started (npm does not always pass the signal on).
  const child = spawn(npm, ['run', script], { stdio: ['inherit', 'pipe', 'pipe'], shell: isWindows, detached: !isWindows });
  const prefix = (stream, out) => {
    let buffered = '';
    stream.on('data', chunk => {
      buffered += chunk.toString();
      const lines = buffered.split(/\r?\n/);
      buffered = lines.pop() ?? '';
      for (const line of lines) out.write(`[${name}] ${line}\n`);
    });
  };
  prefix(child.stdout, process.stdout);
  prefix(child.stderr, process.stderr);
  child.on('exit', code => {
    if (!stopping) {
      console.error(`[${name}] stopped (exit code ${code}). Stopping the other process.`);
      stopAll(code ?? 1);
    }
  });
  children.push(child);
}

function stopAll(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode !== null || !child.pid) continue;
    try {
      if (isWindows) spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
      else process.kill(-child.pid, 'SIGTERM');
    } catch {
      child.kill();
    }
  }
  setTimeout(() => process.exit(code), 500);
}

process.on('SIGINT', () => stopAll(0));
process.on('SIGTERM', () => stopAll(0));

start('api', 'dev:server');
start('web', 'dev');
