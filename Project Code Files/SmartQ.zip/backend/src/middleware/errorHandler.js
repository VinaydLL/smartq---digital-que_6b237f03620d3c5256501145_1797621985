export class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'ApiError';
  }
}

export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    detail: `Route not found: ${req.method} ${req.originalUrl}`
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({ detail: err.message });
  }

  if (err?.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({ detail: messages.join(', ') || 'Validation failed' });
  }

  if (err?.code === 11000) {
    return res.status(400).json({ detail: 'Duplicate record already exists' });
  }

  console.error('[SmartQ Error]', err);
  return res.status(500).json({
    detail: err?.message || 'Internal server error'
  });
}

