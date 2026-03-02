/**
 * Smart Document Chunker
 * Splits documents into overlapping chunks for RAG retrieval.
 * Uses recursive character splitting with configurable chunk size and overlap.
 */
class Chunker {
  constructor(options = {}) {
    this.chunkSize = options.chunkSize || parseInt(process.env.CHUNK_SIZE) || 1000;
    this.chunkOverlap = options.chunkOverlap || parseInt(process.env.CHUNK_OVERLAP) || 200;
    this.separators = ['\n\n', '\n', '. ', ', ', ' ', ''];
  }

  /**
   * Split text into overlapping chunks
   */
  chunk(text, metadata = {}) {
    if (!text || text.trim().length === 0) return [];

    // Clean text
    text = text.replace(/\r\n/g, '\n').replace(/\s+/g, ' ').trim();

    const rawChunks = this._recursiveSplit(text);

    return rawChunks.map((content, index) => ({
      content: content.trim(),
      index,
      metadata: {
        ...metadata,
        chunkIndex: index,
        charStart: text.indexOf(content.trim().substring(0, 50)),
        charLength: content.length,
        wordCount: content.split(/\s+/).length
      }
    })).filter(c => c.content.length > 20); // Remove tiny chunks
  }

  _recursiveSplit(text, separatorIndex = 0) {
    if (text.length <= this.chunkSize) return [text];
    if (separatorIndex >= this.separators.length) {
      // Hard split at chunk size
      return this._hardSplit(text);
    }

    const separator = this.separators[separatorIndex];
    const parts = text.split(separator);

    if (parts.length <= 1) {
      return this._recursiveSplit(text, separatorIndex + 1);
    }

    const chunks = [];
    let currentChunk = '';

    for (const part of parts) {
      const candidate = currentChunk ? currentChunk + separator + part : part;

      if (candidate.length > this.chunkSize && currentChunk) {
        chunks.push(currentChunk);
        // Overlap: include end of previous chunk in start of next
        const overlapText = currentChunk.slice(-this.chunkOverlap);
        currentChunk = overlapText + separator + part;
      } else {
        currentChunk = candidate;
      }
    }

    if (currentChunk) chunks.push(currentChunk);
    return chunks;
  }

  _hardSplit(text) {
    const chunks = [];
    for (let i = 0; i < text.length; i += this.chunkSize - this.chunkOverlap) {
      chunks.push(text.slice(i, i + this.chunkSize));
    }
    return chunks;
  }
}

module.exports = new Chunker();
