const mongoose = require('mongoose');

const chunkSchema = new mongoose.Schema({
  content: { type: String, required: true },
  embedding: [{ type: Number }],
  chunkIndex: { type: Number },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { _id: false });

const documentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  fileName: { type: String, required: true },
  fileType: { type: String, enum: ['pdf', 'docx', 'txt', 'csv'], required: true },
  fileSize: { type: Number },
  rawText: { type: String },
  chunks: [chunkSchema],
  chunkCount: { type: Number, default: 0 },
  status: { type: String, enum: ['processing', 'ready', 'failed'], default: 'processing' },
  error: { type: String },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Document', documentSchema);
