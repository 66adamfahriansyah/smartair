import dotenv from 'dotenv';

dotenv.config();

function parseBoolean(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(String(value).trim().toLowerCase());
}

function parseIntSafe(value, fallback) {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
}

export function getEnvConfig() {
  const allowedOriginsRaw = process.env.CORS_ALLOWED_ORIGINS || '';
  const allowedOrigins = allowedOriginsRaw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  return {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: parseIntSafe(process.env.PORT, 3001),
    appVersion: process.env.APP_VERSION || '2.0.0',
    databaseUrl: (process.env.DATABASE_URL || '').trim(),
    databaseHost: (process.env.DATABASE_HOST || '').trim(),
    databasePort: parseIntSafe(process.env.DATABASE_PORT, 4000),
    databaseUser: (process.env.DATABASE_USER || '').trim(),
    databasePassword: process.env.DATABASE_PASSWORD || '',
    databaseName: (process.env.DATABASE_NAME || 'smartair_node').trim(),
    databaseSsl: parseBoolean(process.env.DATABASE_SSL, true),
    databaseCaPath: (process.env.DATABASE_CA_PATH || '').trim(),
    databasePoolLimit: Math.min(10, Math.max(1, parseIntSafe(process.env.DATABASE_POOL_LIMIT, 4))),
    deviceApiKey: (process.env.DEVICE_API_KEY || '').trim(),
    allowedOrigins,
    mqttBrokerUrl: (process.env.MQTT_BROKER_URL || '').trim(),
    mqttClientId: (process.env.MQTT_CLIENT_ID || 'smartair_bridge_worker').trim(),
    mqttUsername: (process.env.MQTT_USERNAME || '').trim(),
    mqttPassword: process.env.MQTT_PASSWORD || '',
    apiIngestUrl: (process.env.API_INGEST_URL || 'http://localhost:3001/api/readings').trim(),
  };
}
