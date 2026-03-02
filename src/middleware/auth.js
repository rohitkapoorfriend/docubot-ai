const jwt = require('jsonwebtoken');
const User = require('../models/User');
async function auth(req, res, next) {
  try {
    const h = req.headers.authorization;
    if (!h || !h.startsWith('Bearer ')) return res.status(401).json({ success: false, error: 'No token' });
    const decoded = jwt.verify(h.split(' ')[1], process.env.JWT_SECRET || 'dev-secret');
    req.user = await User.findById(decoded.userId).select('-password');
    if (!req.user) return res.status(401).json({ success: false, error: 'User not found' });
    next();
  } catch { res.status(401).json({ success: false, error: 'Invalid token' }); }
}
module.exports = { auth };
