# 🧠 DocuBot AI — Intelligent Document Agent

> **An AI-powered agent that reads your documents (PDF, DOCX, TXT), builds a knowledge base, and answers questions using RAG (Retrieval-Augmented Generation) with conversation memory.**

![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=node.js&logoColor=white)
![OpenAI](https://img.shields.io/badge/OpenAI_GPT--4o-412991?style=flat-square&logo=openai&logoColor=white)
![LangChain](https://img.shields.io/badge/LangChain-1C3C3C?style=flat-square&logo=langchain&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)
![Socket.io](https://img.shields.io/badge/Socket.io-010101?style=flat-square&logo=socket.io&logoColor=white)

🔴 **[Live Demo →](http://localhost:3002)** Upload a PDF and start chatting with it!

---

## 🤯 What Makes This Unique

This is NOT a basic ChatGPT wrapper. It's a **production-grade AI Agent** with:

```
📄 Upload any document (PDF, DOCX, TXT, CSV)
     │
     ▼
🔪 Smart Chunking — splits document into semantic chunks
     │
     ▼
🧮 Embeddings — converts chunks to vectors using OpenAI
     │
     ▼
💾 Vector Store — stores embeddings for fast retrieval
     │
     ▼
❓ User asks a question
     │
     ▼
🔍 RAG Agent — finds relevant chunks + generates answer
     │
     ▼
🧠 Memory — remembers conversation context for follow-ups
     │
     ▼
💬 Real-time response via WebSocket (streaming)
```

## ✨ Features

### 🤖 AI Agent Capabilities
- **Document Understanding** — Upload PDF, DOCX, TXT, CSV files up to 20MB
- **RAG (Retrieval-Augmented Generation)** — Answers grounded in YOUR documents, not hallucinations
- **Conversation Memory** — Remembers context across messages in a session
- **Source Citations** — Shows which document sections the answer came from
- **Multi-Document** — Upload multiple docs, ask questions across all of them
- **Streaming Responses** — Real-time token-by-token streaming via WebSocket

### 🏗️ Production Patterns
- **Smart Chunking** — Recursive character splitting with overlap for context preservation
- **Vector Similarity Search** — Cosine similarity to find the most relevant chunks
- **Token-Aware** — Respects context window limits, manages token budgets
- **Mock Mode** — Runs without OpenAI key using TF-IDF similarity (perfect for demos)
- **Rate Limiting** — Per-user query limits
- **File Validation** — Type checking, size limits, malware-safe processing
- **Docker Ready** — `docker-compose up` and everything runs

### 🎨 Built-in Web UI
- Beautiful dark-theme chat interface
- Drag & drop file upload
- Real-time streaming responses
- Source citation viewer
- Conversation history
- Works on mobile

## 🚀 Quick Start

### Run with Mock AI (No API key needed!)
```bash
git clone https://github.com/rohitkapoorfriend/docubot-ai.git
cd docubot-ai
npm install
MOCK_AI=true npm run dev
```
Open `http://localhost:3002` → Upload a document → Start chatting!

### Run with OpenAI
```bash
cp .env.example .env
# Add your OPENAI_API_KEY to .env
npm run dev
```

### Run with Docker
```bash
docker-compose up
```

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Client (Web UI)                       │
│  ┌──────────┐  ┌──────────┐  ┌───────────────────────┐ │
│  │  Upload   │  │   Chat   │  │  Source Citations     │ │
│  │  Zone     │  │  Window  │  │  Panel                │ │
│  └────┬─────┘  └────┬─────┘  └───────────────────────┘ │
└───────┼──────────────┼──────────────────────────────────┘
        │ REST         │ WebSocket
┌───────▼──────────────▼──────────────────────────────────┐
│                   Node.js Server                         │
│                                                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │  Document     │  │  RAG Agent   │  │  Conversation │  │
│  │  Processor    │  │              │  │  Memory       │  │
│  │              │  │  1. Retrieve  │  │              │  │
│  │  • Parse     │  │  2. Augment   │  │  • Session   │  │
│  │  • Chunk     │  │  3. Generate  │  │  • Context   │  │
│  │  • Embed     │  │              │  │  • Summary   │  │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘  │
│         │                 │                  │           │
│  ┌──────▼─────────────────▼──────────────────▼───────┐  │
│  │              MongoDB                               │  │
│  │  • Documents collection (chunks + embeddings)     │  │
│  │  • Conversations collection (messages + memory)   │  │
│  └───────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────┘
```

## 📡 API Endpoints

### Documents
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/documents/upload` | Upload & process a document |
| GET | `/api/documents` | List uploaded documents |
| GET | `/api/documents/:id` | Get document details & chunks |
| DELETE | `/api/documents/:id` | Delete document & embeddings |

### Chat (REST)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/chat` | Ask a question (returns full response) |
| GET | `/api/chat/history/:sessionId` | Get conversation history |

### Chat (WebSocket — Streaming)
```javascript
// Connect
const socket = io('http://localhost:3002', { auth: { token } });

// Ask a question (streams response token by token)
socket.emit('chat:ask', { 
  question: 'What are the key findings in the report?',
  sessionId: 'session_abc',
  documentIds: ['doc_123']  // optional: limit to specific docs
});

// Receive streaming tokens
socket.on('chat:token', ({ token }) => { /* append token to UI */ });
socket.on('chat:done', ({ sources, fullResponse }) => { /* show citations */ });
socket.on('chat:error', ({ message }) => { /* handle error */ });
```

## 💡 Example Interaction

```
User: [Uploads company-annual-report-2025.pdf]
Bot: ✅ Document processed! 847 chunks created from 42 pages. Ask me anything about it.

User: What was the total revenue?
Bot: Based on the annual report, total revenue for 2025 was $4.2 billion, 
     representing a 15% year-over-year increase. The growth was primarily 
     driven by the cloud services division which contributed $1.8 billion.
     
     📄 Sources: Page 12 (Financial Highlights), Page 28 (Revenue Breakdown)

User: How does that compare to the previous year?
Bot: Compared to 2024's revenue of $3.65 billion, the company achieved 
     $550 million in additional revenue. The cloud division grew 28% while 
     traditional services declined 3%.
     
     📄 Sources: Page 12, Page 29 (YoY Comparison Table)
```

## 🗂️ Project Structure

```
docubot-ai/
├── src/
│   ├── agents/
│   │   ├── rag.agent.js           # Core RAG agent logic
│   │   ├── chunker.js             # Smart document chunking
│   │   ├── embeddings.js          # OpenAI embeddings + mock
│   │   └── vectorStore.js         # MongoDB vector search
│   ├── config/
│   │   ├── database.js            # MongoDB connection
│   │   └── socket.js              # Socket.io setup
│   ├── middleware/
│   │   ├── auth.js                # JWT auth
│   │   ├── upload.js              # Multer file upload config
│   │   └── errorHandler.js        # Global error handler
│   ├── models/
│   │   ├── User.js
│   │   ├── Document.js            # Document + chunks + embeddings
│   │   └── Conversation.js        # Chat history + memory
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── document.routes.js
│   │   └── chat.routes.js
│   ├── services/
│   │   ├── document.service.js    # Document processing pipeline
│   │   └── chat.service.js        # Chat + RAG orchestration
│   ├── utils/
│   │   ├── parsers.js             # PDF, DOCX, CSV parsers
│   │   └── logger.js
│   ├── public/
│   │   └── index.html             # Beautiful chat UI
│   └── app.js
├── uploads/                        # Temporary file storage
├── tests/
├── docker-compose.yml
├── Dockerfile
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## ⚙️ Environment Variables

```env
PORT=3002
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/docubot
OPENAI_API_KEY=sk-your-key-here
OPENAI_MODEL=gpt-4o-mini
EMBEDDING_MODEL=text-embedding-3-small
JWT_SECRET=your-secret
MOCK_AI=false
MAX_FILE_SIZE_MB=20
CHUNK_SIZE=1000
CHUNK_OVERLAP=200
TOP_K_RESULTS=5
```

## 🔬 How RAG Works (For the Curious)

**RAG = Retrieval-Augmented Generation**

Instead of asking GPT to answer from memory (which can hallucinate), RAG:

1. **Retrieves** — Finds the most relevant chunks from your uploaded documents using vector similarity search
2. **Augments** — Injects those chunks into the prompt as context
3. **Generates** — GPT generates an answer grounded in the actual document content

This ensures answers are **factual and traceable** back to the source document.

## 🔑 Tech Stack & Why

| Technology | Why I Chose It |
|-----------|----------------|
| **Node.js + Express** | Fast, event-driven — perfect for streaming responses |
| **Socket.io** | Real-time token streaming for chat UX |
| **OpenAI GPT-4o-mini** | Best cost/performance ratio for production RAG |
| **OpenAI Embeddings** | text-embedding-3-small — fast, cheap, accurate |
| **MongoDB** | Flexible schema for documents + native vector search capability |
| **Multer** | Battle-tested file upload handling |
| **pdf-parse** | Reliable PDF text extraction |
| **mammoth** | DOCX to text conversion |
| **Docker** | Reproducible environment, one-command setup |

## 🧪 Mock Mode (No API Key Needed)

When `MOCK_AI=true`, the system uses:
- **TF-IDF** based similarity instead of OpenAI embeddings
- **Extractive summarization** instead of GPT generation
- Still demonstrates the full RAG pipeline!

Perfect for demos, interviews, and testing.

---

## 🌟 Why This Project Stands Out

1. **AI Agents are the #1 trend of 2026** — This isn't just CRUD, it's agentic AI
2. **RAG is what every company needs** — Every business has documents they want to query
3. **Production patterns** — Chunking, embeddings, vector search, memory, streaming
4. **Beautiful UI** — Not just an API, it has a polished interface anyone can use
5. **Mock mode** — Clients can test without paying for API keys
6. **Real-world utility** — This solves an actual business problem

---

## 👨‍💻 Author

**Rohit Kapoor** — Senior Backend Engineer | 11+ Years

- 📧 rohitkapoorfriend@gmail.com
- 💼 [LinkedIn](https://www.linkedin.com/in/rohit-kapoor-5945a987/)
- 🐙 [GitHub](https://github.com/rohitkapoorfriend)

> 🟢 **Available for remote contract work** — AI/LLM integration, backend APIs, real-time systems

## 📄 License

MIT
