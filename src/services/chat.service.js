const jwt = require('jsonwebtoken');
const ragAgent = require('../agents/rag.agent');
const Conversation = require('../models/Conversation');
const User = require('../models/User');
const logger = require('../utils/logger');

class ChatService {
  async ask(userId, { question, sessionId, documentIds }) {
    // Get or create conversation
    let conversation = await Conversation.findOne({ sessionId, userId });
    if (!conversation) {
      conversation = await Conversation.create({ sessionId, userId, documentIds: documentIds || [], messages: [] });
    }

    // Get conversation history for context
    const history = conversation.messages.map(m => ({ role: m.role, content: m.content }));

    // Run RAG
    const result = await ragAgent.answer(question, { documentIds, userId, conversationHistory: history });

    // Save to conversation
    conversation.messages.push({ role: 'user', content: question });
    conversation.messages.push({ role: 'assistant', content: result.answer, sources: result.sources });
    conversation.updatedAt = new Date();
    await conversation.save();

    return result;
  }

  async getHistory(userId, sessionId) {
    const conversation = await Conversation.findOne({ sessionId, userId });
    return conversation ? conversation.messages : [];
  }
}

// WebSocket handler for streaming
function setupChatSocket(io) {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.query.token;
      if (!token) return next(new Error('Auth required'));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.userId;
      socket.user = await User.findById(decoded.userId).select('-password');
      if (!socket.user) return next(new Error('User not found'));
      next();
    } catch { next(new Error('Invalid token')); }
  });

  io.on('connection', (socket) => {
    logger.info(`🔗 Chat connected: ${socket.user.name}`);

    socket.on('chat:ask', async ({ question, sessionId, documentIds }) => {
      try {
        if (!question?.trim()) {
          return socket.emit('chat:error', { message: 'Question is required' });
        }

        // Get conversation context
        let conversation = await Conversation.findOne({ sessionId, userId: socket.userId });
        if (!conversation) {
          conversation = await Conversation.create({
            sessionId: sessionId || `session_${Date.now()}`,
            userId: socket.userId,
            documentIds: documentIds || [],
            messages: []
          });
        }

        const history = conversation.messages.map(m => ({ role: m.role, content: m.content }));

        // Stream response
        const stream = ragAgent.answerStream(question, {
          documentIds, userId: socket.userId, conversationHistory: history
        });

        let fullResponse = '';
        for await (const event of stream) {
          if (event.type === 'token') {
            fullResponse += event.content;
            socket.emit('chat:token', { token: event.content });
          } else if (event.type === 'done') {
            // Save conversation
            conversation.messages.push({ role: 'user', content: question });
            conversation.messages.push({ role: 'assistant', content: event.fullResponse || fullResponse, sources: event.sources });
            conversation.updatedAt = new Date();
            await conversation.save();

            socket.emit('chat:done', { sources: event.sources, fullResponse: event.fullResponse || fullResponse });
          } else if (event.type === 'error') {
            socket.emit('chat:error', { message: event.message });
          }
        }
      } catch (error) {
        logger.error('Chat error:', error.message);
        socket.emit('chat:error', { message: 'Failed to process question' });
      }
    });

    socket.on('disconnect', () => logger.info(`❌ Chat disconnected: ${socket.user.name}`));
  });
}

module.exports = { ChatService: new ChatService(), setupChatSocket };
