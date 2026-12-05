export class AppError extends Error {
  constructor(statusCode, code, message) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
  }
}

export function notFoundHandler(req, res) {
  return res.status(404).json({
    status: 'error',
    code: 'NOT_FOUND',
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`,
  });
}

export function errorHandler(err, _req, res, _next) {
  const statusCode = err.statusCode || (err.type === 'entity.parse.failed' ? 400 : 500);
  const code = err.code || (statusCode === 400 ? 'BAD_REQUEST' : 'INTERNAL_ERROR');

  if (statusCode >= 500) {
    console.error(`[SmartAir API Error] ${code}:`, err.message);
  }

  let publicMessage = 'Terjadi kesalahan pada server.';
  if (err.isOperational) {
    publicMessage = err.message;
  } else if (err.type === 'entity.parse.failed') {
    publicMessage = 'Format JSON pada request body tidak valid.';
  } else if (err.code === 'DB_NOT_CONFIGURED') {
    publicMessage = err.message;
  } else if (statusCode === 503) {
    publicMessage = 'Layanan database sedang tidak tersedia.';
  }

  return res.status(statusCode).json({
    status: 'error',
    code,
    message: publicMessage,
  });
}
