const logger = require('../utils/logger');
function errorHandler(err, req, res, next) {
  logger.error(err.message, { stack: err.stack, path: req.path });
  if (err.code === 11000) return res.status(409).json({ success: false, error: 'Duplicate entry' });
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ success: false, error: 'File too large' });
  res.status(500).json({ success: false, error: process.env.NODE_ENV === 'production' ? 'Internal error' : err.message });
}
module.exports = { errorHandler };
