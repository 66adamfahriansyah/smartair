import crypto from 'node:crypto';
import mqtt from 'mqtt';
import { closeDbPool, getDbPool } from '../config/db.js';
import { getEnvConfig } from '../config/env.js';

/**
 * Standalone MQTT-to-HTTP Bridge Worker
 * Digunakan pada host always-on (VPS / Railway / Render / PC lokal) apabila ESP32
 * mengirim data melalui broker MQTT dan belum menembak HTTPS POST /api/readings langsung.
 * Vercel Serverless Functions tidak mempertahankan koneksi subscriber MQTT 24/7.
 */
async function startMqttBridge() {
  const env = getEnvConfig();

  if (!env.mqttBrokerUrl) {
    console.error('[MQTT Bridge] MQTT_BROKER_URL belum diatur di .env');
    process.exit(1);
  }
  if (!env.deviceApiKey) {
    console.error('[MQTT Bridge] DEVICE_API_KEY wajib diatur di .env agar bridge dapat mengirim ke POST /api/readings');
    process.exit(1);
  }

  let topic;
  let brokerUrl;
  let clientId;
  try {
    const [rows] = await getDbPool().execute(
      `SELECT mqtt_enabled, mqtt_broker_host, mqtt_topic_subscribe, mqtt_client_id
       FROM system_settings WHERE id = 1 LIMIT 1`
    );
    const settings = rows[0];
    if (!settings) {
      throw new Error('Pengaturan MQTT belum tersedia di database.');
    }
    if (!settings.mqtt_enabled) {
      throw new Error('MQTT dinonaktifkan pada Pengaturan sistem.');
    }
    if (typeof settings.mqtt_broker_host !== 'string' || !settings.mqtt_broker_host.trim()) {
      throw new Error('Host broker MQTT belum diatur pada Pengaturan sistem.');
    }
    topic = typeof settings.mqtt_topic_subscribe === 'string'
      ? settings.mqtt_topic_subscribe.trim()
      : '';
    if (!topic) {
      throw new Error('Topic MQTT belum diatur pada Pengaturan sistem.');
    }
    brokerUrl = new URL(env.mqttBrokerUrl);
    brokerUrl.hostname = settings.mqtt_broker_host.trim();
    clientId = settings.mqtt_client_id || env.mqttClientId;
  } finally {
    await closeDbPool();
  }

  console.log(`[MQTT Bridge] Menghubungkan ke ${brokerUrl.protocol}//${brokerUrl.hostname}:${brokerUrl.port} (topic: ${topic})...`);
  const client = mqtt.connect(brokerUrl.toString(), {
    clientId: `${clientId}_${crypto.randomBytes(3).toString('hex')}`,
    username: env.mqttUsername || undefined,
    password: env.mqttPassword || undefined,
    reconnectPeriod: 4000,
    connectTimeout: 10000,
  });

  client.on('connect', () => {
    console.log('[MQTT Bridge] Terhubung ke broker MQTT.');
    client.subscribe(topic, (err) => {
      if (err) {
        console.error('[MQTT Bridge] Gagal subscribe topic:', err.message);
      } else {
        console.log(`[MQTT Bridge] Subscribed ke ${topic}`);
      }
    });
  });

  client.on('reconnect', () => {
    console.log('[MQTT Bridge] Menyambung ulang ke broker MQTT...');
  });

  client.on('error', (err) => {
    console.error('[MQTT Bridge] Error broker:', err.message);
  });

  client.on('message', async (topic, payloadBuf) => {
    try {
      const raw = payloadBuf.toString('utf8');
      const parsed = JSON.parse(raw);

      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Payload bukan objek JSON.');
      }

      const clientMsgId = parsed.client_msg_id || crypto.randomUUID();

      const response = await fetch(env.apiIngestUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Device-Key': env.deviceApiKey,
        },
        body: JSON.stringify({
          ...parsed,
          client_msg_id: clientMsgId,
          source_channel: 'mqtt_bridge',
        }),
      });

      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        console.warn(`[MQTT Bridge] API menolak payload (${response.status}):`, body.message || response.statusText);
      } else {
        console.log(`[MQTT Bridge] Data diteruskan -> reading_id=${body.reading_id || 'ok'} (${body.status})`);
      }
    } catch (error) {
      console.error('[MQTT Bridge] Gagal memproses pesan MQTT:', error.message);
    }
  });
}

startMqttBridge().catch((error) => {
  console.error('[MQTT Bridge] Gagal memulai worker:', error.message);
  process.exitCode = 1;
});
