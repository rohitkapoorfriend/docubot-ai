const Document = require('../models/Document');
const embeddingService = require('./embeddings');
const logger = require('../utils/logger');

class VectorStore {
  /**
   * Store document chunks with embeddings
   */
  async storeChunks(documentId, chunks) {
    const batchSize = 20;
    const storedChunks = [];

    for (let i = 0; i < chunks.length; i += batchSize) {
      const batch = chunks.slice(i, i + batchSize);
      const texts = batch.map(c => c.content);

      const embeddings = await embeddingService.embedBatch(texts);

      const chunkDocs = batch.map((chunk, idx) => ({
        content: chunk.content,
        embedding: embeddings[idx],
        chunkIndex: chunk.index,
        metadata: chunk.metadata
      }));

      storedChunks.push(...chunkDocs);
      logger.debug(`Embedded batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(chunks.length / batchSize)}`);
    }

    await Document.findByIdAndUpdate(documentId, {
      $set: { chunks: storedChunks, status: 'ready', chunkCount: storedChunks.length }
    });

    logger.info(`Stored ${storedChunks.length} chunks for document ${documentId}`);
    return storedChunks.length;
  }

  /**
   * Search for most relevant chunks across documents
   */
  async search(query, options = {}) {
    const { documentIds, topK = parseInt(process.env.TOP_K_RESULTS) || 5, userId } = options;

    const queryEmbedding = await embeddingService.embed(query);

    // Build filter
    const filter = { status: 'ready' };
    if (documentIds && documentIds.length > 0) {
      filter._id = { $in: documentIds };
    }
    if (userId) filter.userId = userId;

    const documents = await Document.find(filter).select('chunks fileName').lean();

    // Calculate similarity for each chunk
    const results = [];
    for (const doc of documents) {
      for (const chunk of (doc.chunks || [])) {
        if (!chunk.embedding) continue;
        const score = embeddingService.cosineSimilarity(queryEmbedding, chunk.embedding);
        results.push({
          content: chunk.content,
          score,
          documentId: doc._id,
          fileName: doc.fileName,
          chunkIndex: chunk.chunkIndex,
          metadata: chunk.metadata
        });
      }
    }

    // Sort by relevance and return top K
    results.sort((a, b) => b.score - a.score);
    return results.slice(0, topK);
  }
}

module.exports = new VectorStore();
