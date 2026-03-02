const Document = require('../models/Document');
const { parseFile } = require('../utils/parsers');
const chunker = require('../agents/chunker');
const vectorStore = require('../agents/vectorStore');
const logger = require('../utils/logger');
const fs = require('fs');

class DocumentService {
  async processUpload(userId, file) {
    const doc = await Document.create({
      userId,
      fileName: file.originalname,
      fileType: file.originalname.split('.').pop().toLowerCase(),
      fileSize: file.size,
      status: 'processing'
    });

    // Process async (don't block the response)
    this._processAsync(doc._id, file.path, file.originalname).catch(err => {
      logger.error(`Processing failed for ${doc._id}:`, err.message);
    });

    return doc;
  }

  async _processAsync(docId, filePath, fileName) {
    try {
      // Step 1: Parse document
      logger.info(`📄 Parsing: ${fileName}`);
      const parsed = await parseFile(filePath);

      // Step 2: Chunk
      logger.info(`🔪 Chunking: ${parsed.text.length} chars`);
      const chunks = chunker.chunk(parsed.text, { fileName });

      // Step 3: Embed & store
      logger.info(`🧮 Embedding: ${chunks.length} chunks`);
      await vectorStore.storeChunks(docId, chunks);

      // Update document
      await Document.findByIdAndUpdate(docId, {
        rawText: parsed.text.substring(0, 50000), // Store first 50k chars
        status: 'ready',
        chunkCount: chunks.length
      });

      // Cleanup temp file
      try { fs.unlinkSync(filePath); } catch {}

      logger.info(`✅ Document ready: ${fileName} (${chunks.length} chunks)`);
    } catch (error) {
      await Document.findByIdAndUpdate(docId, { status: 'failed', error: error.message });
      try { fs.unlinkSync(filePath); } catch {}
      throw error;
    }
  }

  async list(userId) {
    return Document.find({ userId }).select('-chunks -rawText').sort({ createdAt: -1 });
  }

  async getById(userId, docId) {
    return Document.findOne({ _id: docId, userId }).select('-chunks.embedding');
  }

  async delete(userId, docId) {
    return Document.findOneAndDelete({ _id: docId, userId });
  }
}

module.exports = new DocumentService();
