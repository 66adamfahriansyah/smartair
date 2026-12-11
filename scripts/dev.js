import { spawn } from 'node:child_process';

const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

console.log('Menjalankan SmartAir Node Backend (3001) & Frontend Vite (5173)...');

const apiProc = spawn(process.execPath, ['backend/server.js'], {
  stdio: 'inherit',
});

const webProc = spawn(npmCmd, ['--prefix', 'frontend', 'run', 'dev'], {
  stdio: 'inherit',
  shell: isWindows,
});

function shutdown(signal) {
  if (!apiProc.killed) apiProc.kill(signal);
  if (!webProc.killed) webProc.kill(signal);
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

apiProc.on('exit', (code) => {
  if (code && code !== 0) {
    console.error(`[dev] Backend berhenti dengan kode ${code}`);
  }
});

webProc.on('exit', (code) => {
  if (code && code !== 0) {
    console.error(`[dev] Frontend berhenti dengan kode ${code}`);
  }
  if (!apiProc.killed) apiProc.kill('SIGTERM');
  process.exit(code ?? 0);
});
