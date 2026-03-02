const OpenAI = require('openai');
const logger = require('../utils/logger');

class EmbeddingService {
  constructor() {
    this.client = null;
    this.model = process.env.EMBEDDING_MODEL || 'text-embedding-3-small';
    this.dimensions = 1536;
  }

  _getClient() {
    if (!this.client && process.env.MOCK_AI !== 'true') {
      this.client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    }
    return this.client;
  }

  async embed(text) {
    if (process.env.MOCK_AI === 'true') return this._mockEmbed(text);
    return this._openAIEmbed(text);
  }

  async embedBatch(texts) {
    if (process.env.MOCK_AI === 'true') return texts.map(t => this._mockEmbed(t));

    const client = this._getClient();
    try {
      const response = await client.embeddings.create({ model: this.model, input: texts });
      return response.data.map(d => d.embedding);
    } catch (error) {
      logger.error('Batch embedding failed:', error.message);
      throw error;
    }
  }

  async _openAIEmbed(text) {
    const client = this._getClient();
    try {
      const response = await client.embeddings.create({ model: this.model, input: text });
      return response.data[0].embedding;
    } catch (error) {
      logger.error('Embedding failed:', error.message);
      throw error;
    }
  }

  // TF-IDF inspired mock embedding for demo mode
  _mockEmbed(text) {
    const words = text.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/);
    const vector = new Array(128).fill(0);

    words.forEach((word, i) => {
      let hash = 0;
      for (let j = 0; j < word.length; j++) {
        hash = ((hash << 5) - hash + word.charCodeAt(j)) | 0;
      }
      const idx = Math.abs(hash) % 128;
      vector[idx] += 1 / (1 + Math.log(1 + i)); // TF-IDF-like weighting
    });

    // Normalize to unit vector
    const magnitude = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0)) || 1;
    return vector.map(v => v / magnitude);
  }

  cosineSimilarity(a, b) {
    let dot = 0, magA = 0, magB = 0;
    const len = Math.min(a.length, b.length);
    for (let i = 0; i < len; i++) {
      dot += a[i] * b[i];
      magA += a[i] * a[i];
      magB += b[i] * b[i];
    }
    return dot / (Math.sqrt(magA) * Math.sqrt(magB) || 1);
  }
}

module.exports = new EmbeddingService();
