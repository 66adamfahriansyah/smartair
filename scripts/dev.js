import { spawn } from 'node:child_process';
import { getEnvConfig } from '../backend/config/env.js';

const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';
const env = getEnvConfig();
const shouldStartMqttBridge = Boolean(env.mqttBrokerUrl && env.deviceApiKey);

console.log('Menjalankan SmartAir Node Backend (3001) & Frontend Vite (5173)...');

const apiProc = spawn(process.execPath, ['backend/server.js'], {
  stdio: 'inherit',
});

const webProc = spawn(npmCmd, ['--prefix', 'frontend', 'run', 'dev'], {
  stdio: 'inherit',
  shell: isWindows,
});

const bridgeProc = shouldStartMqttBridge
  ? spawn(process.execPath, ['backend/workers/mqttBridge.js'], { stdio: 'inherit' })
  : null;

if (bridgeProc) {
  console.log('[dev] MQTT Bridge dijalankan untuk menyimpan pembacaan ke database.');
} else {
  console.log('[dev] MQTT Bridge tidak dijalankan: atur MQTT_BROKER_URL dan DEVICE_API_KEY pada .env.');
}

function shutdown(signal) {
  if (!apiProc.killed) apiProc.kill(signal);
  if (!webProc.killed) webProc.kill(signal);
  if (bridgeProc && !bridgeProc.killed) bridgeProc.kill(signal);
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
  if (bridgeProc && !bridgeProc.killed) bridgeProc.kill('SIGTERM');
  process.exit(code ?? 0);
});

bridgeProc?.on('exit', (code) => {
  if (code && code !== 0) {
    console.error(`[dev] MQTT Bridge berhenti dengan kode ${code}`);
  }
});
