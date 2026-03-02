const express = require('express');
const { auth } = require('../middleware/auth');
const { ChatService } = require('../services/chat.service');
const router = express.Router();

router.use(auth);

router.post('/', async (req, res, next) => {
  try {
    const { question, sessionId, documentIds } = req.body;
    if (!question) return res.status(400).json({ success: false, error: 'Question required' });
    const result = await ChatService.ask(req.user._id, { question, sessionId: sessionId || `s_${Date.now()}`, documentIds });
    res.json({ success: true, data: result });
  } catch (error) { next(error); }
});

router.get('/history/:sessionId', async (req, res, next) => {
  try {
    const messages = await ChatService.getHistory(req.user._id, req.params.sessionId);
    res.json({ success: true, data: messages });
  } catch (error) { next(error); }
});

module.exports = router;
