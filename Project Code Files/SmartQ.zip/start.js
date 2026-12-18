import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

function isPortOpen(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(500);
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('error', () => {
      resolve(false);
    });
    socket.connect(port, host);
  });
}

function prefixStream(stream, label, target) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (line.trim().length > 0) {
        target.write(`[${label}] ${line}\n`);
      }
    }
  });
  stream.on('end', () => {
    if (buffer.trim().length > 0) {
      target.write(`[${label}] ${buffer}\n`);
    }
  });
}

function runSyncInstall(dir) {
  return new Promise((resolve, reject) => {
    const proc = spawn(npmCmd, ['install'], {
      cwd: dir,
      stdio: 'inherit',
      shell: isWindows
    });
    proc.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`npm install failed in ${dir} with code ${code}`));
    });
  });
}

async function ensureDependencies() {
  const backendModules = path.join(__dirname, 'backend', 'node_modules');
  const frontendModules = path.join(__dirname, 'frontend', 'node_modules');

  if (!fs.existsSync(backendModules)) {
    console.log('[SmartQ] Installing backend dependencies...');
    await runSyncInstall(path.join(__dirname, 'backend'));
  }
  if (!fs.existsSync(frontendModules)) {
    console.log('[SmartQ] Installing frontend dependencies...');
    await runSyncInstall(path.join(__dirname, 'frontend'));
  }
}

async function main() {
  await ensureDependencies();

  const backendAlreadyRunning = await isPortOpen(8000);
  const frontendAlreadyRunning = await isPortOpen(5173);
  const children = [];

  if (backendAlreadyRunning) {
    console.log('[SmartQ] Express backend is already running on http://127.0.0.1:8000');
  } else {
    console.log('[SmartQ] Starting Express + MongoDB backend (http://127.0.0.1:8000)...');
    const server = spawn(npmCmd, ['run', 'dev'], {
      cwd: path.join(__dirname, 'backend'),
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: isWindows
    });
    prefixStream(server.stdout, 'SERVER', process.stdout);
    prefixStream(server.stderr, 'SERVER', process.stderr);
    children.push({ name: 'Backend', proc: server });
  }

  if (frontendAlreadyRunning) {
    console.log('[SmartQ] React frontend is already running on http://localhost:5173');
  } else {
    console.log('[SmartQ] Starting React + Vite frontend (http://localhost:5173)...');
    const client = spawn(npmCmd, ['run', 'dev'], {
      cwd: path.join(__dirname, 'frontend'),
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: isWindows
    });
    prefixStream(client.stdout, 'CLIENT', process.stdout);
    prefixStream(client.stderr, 'CLIENT', process.stderr);
    children.push({ name: 'Frontend', proc: client });
  }

  if (children.length === 0) {
    console.log('[SmartQ] Both backend and frontend are already running!');
    return;
  }

  let shuttingDown = false;
  const shutdown = (signal = 'SIGTERM') => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`\n[SmartQ] Stopping services (${signal})...`);
    for (const { proc } of children) {
      if (!proc.killed) proc.kill();
    }
    setTimeout(() => process.exit(0), 300);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  for (const { name, proc } of children) {
    proc.on('exit', (code) => {
      if (!shuttingDown) {
        console.error(`[SmartQ] ${name} exited with code ${code}`);
        shutdown(`${name.toUpperCase()}_EXIT`);
      }
    });
  }
}

main().catch((err) => {
  console.error('[SmartQ] Startup failed:', err);
  process.exit(1);
});
