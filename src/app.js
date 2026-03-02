require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const logger = require('./utils/logger');
const { errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth.routes');
const documentRoutes = require('./routes/document.routes');
const chatRoutes = require('./routes/chat.routes');
const { setupChatSocket } = require('./services/chat.service');

const app = express();
const server = http.createServer(app);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.get('/health', (req, res) => res.json({ status: 'ok', uptime: process.uptime(), mode: process.env.MOCK_AI === 'true' ? 'mock' : 'live' }));

app.use('/api/auth', authRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/chat', chatRoutes);
app.use((req, res) => res.status(404).json({ success: false, error: 'Not found' }));
app.use(errorHandler);

const io = new Server(server, { cors: { origin: '*' } });
setupChatSocket(io);

async function start() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/docubot');
  logger.info('✅ MongoDB connected');

  const PORT = process.env.PORT || 3002;
  server.listen(PORT, () => {
    logger.info(`🧠 DocuBot AI running on port ${PORT}`);
    logger.info(`🌐 Open http://localhost:${PORT}`);
    logger.info(`🤖 AI Mode: ${process.env.MOCK_AI === 'true' ? 'MOCK (no API key needed)' : 'LIVE (OpenAI)'}`);
  });
}

start().catch(err => { logger.error('Startup failed:', err); process.exit(1); });
module.exports = { app, server };
