const OpenAI = require('openai');
const vectorStore = require('./vectorStore');
const logger = require('../utils/logger');

const SYSTEM_PROMPT = `You are DocuBot, an intelligent document assistant. You answer questions based ONLY on the provided document context. Rules:
- Answer based on the context provided. If the answer isn't in the context, say "I couldn't find that information in the uploaded documents."
- Be precise and cite which document sections your answer comes from.
- If the user asks a follow-up question, use the conversation history for context.
- Keep answers concise but thorough. Use bullet points for lists.
- Never make up information not present in the documents.`;

class RAGAgent {
  constructor() {
    this.client = null;
    this.model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  }

  _getClient() {
    if (!this.client && process.env.MOCK_AI !== 'true') {
      this.client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    }
    return this.client;
  }

  /**
   * Full RAG pipeline: Retrieve → Augment → Generate
   */
  async answer(question, options = {}) {
    const { documentIds, userId, conversationHistory = [] } = options;

    // Step 1: RETRIEVE relevant chunks
    const relevantChunks = await vectorStore.search(question, {
      documentIds, userId, topK: 5
    });

    if (relevantChunks.length === 0) {
      return {
        answer: "I don't have any documents to search. Please upload a document first.",
        sources: [],
        tokensUsed: 0
      };
    }

    // Step 2: AUGMENT — build context from chunks
    const context = relevantChunks
      .map((chunk, i) => `[Source ${i + 1}: ${chunk.fileName}, Section ${chunk.chunkIndex + 1}]\n${chunk.content}`)
      .join('\n\n---\n\n');

    // Step 3: GENERATE answer
    if (process.env.MOCK_AI === 'true') {
      return this._mockAnswer(question, relevantChunks, context);
    }

    return this._openAIAnswer(question, context, conversationHistory, relevantChunks);
  }

  /**
   * Streaming version for WebSocket
   */
  async *answerStream(question, options = {}) {
    const { documentIds, userId, conversationHistory = [] } = options;

    const relevantChunks = await vectorStore.search(question, {
      documentIds, userId, topK: 5
    });

    if (relevantChunks.length === 0) {
      yield { type: 'token', content: "I don't have any documents to search. Please upload a document first." };
      yield { type: 'done', sources: [] };
      return;
    }

    const context = relevantChunks
      .map((chunk, i) => `[Source ${i + 1}: ${chunk.fileName}, Section ${chunk.chunkIndex + 1}]\n${chunk.content}`)
      .join('\n\n---\n\n');

    if (process.env.MOCK_AI === 'true') {
      const result = this._mockAnswer(question, relevantChunks, context);
      const words = result.answer.split(' ');
      for (const word of words) {
        yield { type: 'token', content: word + ' ' };
        await new Promise(r => setTimeout(r, 30)); // Simulate streaming
      }
      yield { type: 'done', sources: result.sources, fullResponse: result.answer };
      return;
    }

    // Real OpenAI streaming
    const client = this._getClient();
    const messages = this._buildMessages(question, context, conversationHistory);

    try {
      const stream = await client.chat.completions.create({
        model: this.model,
        messages,
        stream: true,
        temperature: 0.3,
        max_tokens: 1500
      });

      let fullResponse = '';
      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || '';
        if (content) {
          fullResponse += content;
          yield { type: 'token', content };
        }
      }

      const sources = relevantChunks.map(c => ({
        fileName: c.fileName,
        section: c.chunkIndex + 1,
        score: Math.round(c.score * 100) / 100,
        preview: c.content.substring(0, 150) + '...'
      }));

      yield { type: 'done', sources, fullResponse };
    } catch (error) {
      logger.error('Streaming error:', error.message);
      yield { type: 'error', message: error.message };
    }
  }

  async _openAIAnswer(question, context, conversationHistory, relevantChunks) {
    const client = this._getClient();
    const messages = this._buildMessages(question, context, conversationHistory);

    try {
      const response = await client.chat.completions.create({
        model: this.model,
        messages,
        temperature: 0.3,
        max_tokens: 1500
      });

      const answer = response.choices[0].message.content;
      const sources = relevantChunks.map(c => ({
        fileName: c.fileName,
        section: c.chunkIndex + 1,
        score: Math.round(c.score * 100) / 100,
        preview: c.content.substring(0, 150) + '...'
      }));

      return { answer, sources, tokensUsed: response.usage?.total_tokens || 0 };
    } catch (error) {
      logger.error('OpenAI error:', error.message);
      throw error;
    }
  }

  _buildMessages(question, context, conversationHistory) {
    const messages = [{ role: 'system', content: SYSTEM_PROMPT }];

    // Add conversation history (last 6 messages for context)
    const recentHistory = conversationHistory.slice(-6);
    for (const msg of recentHistory) {
      messages.push({ role: msg.role, content: msg.content });
    }

    // Add current question with context
    messages.push({
      role: 'user',
      content: `Based on the following document context, answer the question.\n\n--- DOCUMENT CONTEXT ---\n${context}\n--- END CONTEXT ---\n\nQuestion: ${question}`
    });

    return messages;
  }

  _mockAnswer(question, relevantChunks, context) {
    // Extract key sentences from relevant chunks as answer
    const sentences = relevantChunks
      .flatMap(c => c.content.split(/[.!?]+/).filter(s => s.trim().length > 20))
      .slice(0, 5);

    const answer = sentences.length > 0
      ? `Based on the uploaded documents, here's what I found:\n\n${sentences.map(s => `• ${s.trim()}.`).join('\n')}\n\n📄 This information comes from ${[...new Set(relevantChunks.map(c => c.fileName))].join(', ')}.`
      : "I found relevant sections but couldn't extract a clear answer. Try rephrasing your question.";

    const sources = relevantChunks.map(c => ({
      fileName: c.fileName,
      section: c.chunkIndex + 1,
      score: Math.round(c.score * 100) / 100,
      preview: c.content.substring(0, 150) + '...'
    }));

    return { answer, sources, tokensUsed: 0 };
  }
}

module.exports = new RAGAgent();
