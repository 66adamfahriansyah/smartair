import { evaluateDeviceOnlineStatus } from './airQuality.js';

const COOLDOWN_MINUTES = 10;

async function hasRecentAlert(db, deviceId, parameter, alertType) {
  const [rows] = await db.execute(
    `SELECT id FROM notifications
     WHERE device_id = ? AND parameter = ? AND alert_type = ?
       AND created_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL ? MINUTE)
     ORDER BY id DESC LIMIT 1`,
    [deviceId, parameter, alertType, COOLDOWN_MINUTES]
  );
  return rows.length > 0;
}

async function insertNotification(db, notif) {
  await db.execute(
    `INSERT INTO notifications
     (device_id, reading_id, parameter, alert_type, title, message, reading_value, unit, threshold_value)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      notif.deviceId,
      notif.readingId ?? null,
      notif.parameter,
      notif.alertType,
      notif.title,
      notif.message,
      notif.readingValue ?? null,
      notif.unit ?? null,
      notif.thresholdValue ?? null,
    ]
  );
}

export async function evaluateReadingNotifications(db, payload, settings) {
  const {
    deviceId,
    readingId,
    pm25,
    mqIndeks,
    mqWarmup,
    suhu,
    kelembapan,
    wasOffline,
  } = payload;

  const created = [];

  if (wasOffline) {
    const recentOnline = await hasRecentAlert(db, deviceId, 'device_status', 'device_online');
    if (!recentOnline) {
      const n = {
        deviceId,
        readingId,
        parameter: 'device_status',
        alertType: 'device_online',
        title: `Perangkat ${deviceId} kembali online`,
        message: `Perangkat ${deviceId} kembali mengirimkan data sensor setelah melewati batas waktu offline (${settings.device_offline_seconds} detik).`,
        readingValue: null,
        unit: null,
        thresholdValue: Number(settings.device_offline_seconds),
      };
      await insertNotification(db, n);
      created.push(n);
    }
  }

  // Aturan Partikulat (Sharp GP2Y1010AU0F)
  const pmWarn = Number(settings.pm25_warn_threshold);
  const pmCrit = Number(settings.pm25_crit_threshold);
  if (pm25 >= pmCrit) {
    if (!(await hasRecentAlert(db, deviceId, 'pm25', 'critical'))) {
      const n = {
        deviceId,
        readingId,
        parameter: 'pm25',
        alertType: 'critical',
        title: `Estimasi partikulat tinggi di ${deviceId}`,
        message: `Pembacaan Sharp GP2Y1010AU0F mencapai ${pm25.toFixed(1)} µg/m³, melampaui ambang kritis (${pmCrit} µg/m³).`,
        readingValue: pm25,
        unit: 'µg/m³',
        thresholdValue: pmCrit,
      };
      await insertNotification(db, n);
      created.push(n);
    }
  } else if (pm25 >= pmWarn) {
    if (!(await hasRecentAlert(db, deviceId, 'pm25', 'warning'))) {
      const n = {
        deviceId,
        readingId,
        parameter: 'pm25',
        alertType: 'warning',
        title: `Estimasi partikulat meningkat di ${deviceId}`,
        message: `Pembacaan Sharp GP2Y1010AU0F tercatat ${pm25.toFixed(1)} µg/m³, melebihi ambang peringatan (${pmWarn} µg/m³).`,
        readingValue: pm25,
        unit: 'µg/m³',
        thresholdValue: pmWarn,
      };
      await insertNotification(db, n);
      created.push(n);
    }
  }

  // Aturan Gas MQ-135 (hanya saat tidak dalam fase pemanasan)
  const mqWarn = Number(settings.mq_warn_threshold);
  if (!mqWarmup && mqIndeks !== null && mqIndeks !== undefined && mqIndeks >= mqWarn) {
    if (!(await hasRecentAlert(db, deviceId, 'mq135', 'warning'))) {
      const n = {
        deviceId,
        readingId,
        parameter: 'mq135',
        alertType: 'warning',
        title: `Respons gas MQ-135 tinggi di ${deviceId}`,
        message: `Indeks relatif MQ-135 mencapai ${mqIndeks} (ambang peringatan ${mqWarn}).`,
        readingValue: mqIndeks,
        unit: 'indeks',
        thresholdValue: mqWarn,
      };
      await insertNotification(db, n);
      created.push(n);
    }
  }

  // Aturan Suhu DHT22
  const tempHigh = Number(settings.temp_high_threshold);
  const tempLow = Number(settings.temp_low_threshold);
  if (suhu !== null && suhu !== undefined) {
    if (suhu >= tempHigh && !(await hasRecentAlert(db, deviceId, 'suhu', 'warning'))) {
      const n = {
        deviceId,
        readingId,
        parameter: 'suhu',
        alertType: 'warning',
        title: `Suhu lingkungan tinggi di ${deviceId}`,
        message: `Suhu DHT22 mencapai ${suhu.toFixed(1)} °C, melampaui ambang atas (${tempHigh} °C).`,
        readingValue: suhu,
        unit: '°C',
        thresholdValue: tempHigh,
      };
      await insertNotification(db, n);
      created.push(n);
    } else if (suhu <= tempLow && !(await hasRecentAlert(db, deviceId, 'suhu', 'warning'))) {
      const n = {
        deviceId,
        readingId,
        parameter: 'suhu',
        alertType: 'warning',
        title: `Suhu lingkungan rendah di ${deviceId}`,
        message: `Suhu DHT22 turun hingga ${suhu.toFixed(1)} °C, di bawah ambang batas (${tempLow} °C).`,
        readingValue: suhu,
        unit: '°C',
        thresholdValue: tempLow,
      };
      await insertNotification(db, n);
      created.push(n);
    }
  }

  // Aturan Kelembapan DHT22
  const humHigh = Number(settings.humidity_high_threshold);
  const humLow = Number(settings.humidity_low_threshold);
  if (kelembapan !== null && kelembapan !== undefined) {
    if (kelembapan >= humHigh && !(await hasRecentAlert(db, deviceId, 'kelembapan', 'warning'))) {
      const n = {
        deviceId,
        readingId,
        parameter: 'kelembapan',
        alertType: 'warning',
        title: `Kelembapan tinggi di ${deviceId}`,
        message: `Kelembapan DHT22 tercatat ${kelembapan.toFixed(1)} %RH, melebihi ambang atas (${humHigh} %RH).`,
        readingValue: kelembapan,
        unit: '%RH',
        thresholdValue: humHigh,
      };
      await insertNotification(db, n);
      created.push(n);
    } else if (kelembapan <= humLow && !(await hasRecentAlert(db, deviceId, 'kelembapan', 'warning'))) {
      const n = {
        deviceId,
        readingId,
        parameter: 'kelembapan',
        alertType: 'warning',
        title: `Kelembapan rendah di ${deviceId}`,
        message: `Kelembapan DHT22 turun ke ${kelembapan.toFixed(1)} %RH, di bawah ambang batas (${humLow} %RH).`,
        readingValue: kelembapan,
        unit: '%RH',
        thresholdValue: humLow,
      };
      await insertNotification(db, n);
      created.push(n);
    }
  }

  return created;
}

export async function syncOfflineDeviceNotifications(db, settings) {
  const thresholdSec = Number(settings?.device_offline_seconds) || 60;
  const [devices] = await db.execute(
    'SELECT device_id, name, last_seen_at FROM devices WHERE is_allowed = 1 AND last_seen_at IS NOT NULL'
  );

  for (const dev of devices) {
    const statusInfo = evaluateDeviceOnlineStatus(dev.last_seen_at, thresholdSec);
    if (statusInfo.status === 'offline') {
      const [existing] = await db.execute(
        `SELECT id FROM notifications
         WHERE device_id = ? AND parameter = 'device_status' AND alert_type = 'device_offline'
           AND created_at >= ?
         LIMIT 1`,
        [dev.device_id, dev.last_seen_at]
      );
      if (existing.length === 0) {
        await insertNotification(db, {
          deviceId: dev.device_id,
          readingId: null,
          parameter: 'device_status',
          alertType: 'device_offline',
          title: `Perangkat ${dev.name || dev.device_id} offline`,
          message: `Tidak ada data sensor yang diterima dari ${dev.device_id} selama lebih dari ${thresholdSec} detik.`,
          readingValue: statusInfo.ageSeconds,
          unit: 'detik',
          thresholdValue: thresholdSec,
        });
      }
    }
  }
}
