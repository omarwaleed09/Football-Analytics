# ⚽ Football Analytics Assistant — Graph RAG

> A multi-agent AI system that answers football questions using a **Neo4j knowledge graph** combined with **Pinecone semantic search**, powered by **LangGraph** and **Groq LLaMA**.

---

## 🎬 Demo


[Watch Demo](https://github.com/user-attachments/assets/a955d91b-ea3d-4ec1-8cfc-933e28bd54e5)

---

## 🧠 What is Graph RAG?

Traditional RAG retrieves text chunks from a vector database. **Graph RAG** goes further — it combines:

- 🕸️ **Neo4j Knowledge Graph** — stores structured relationships (who played where, who managed whom, who won what)
- 🔮 **Pinecone Vector Store** — stores semantic descriptions for fuzzy, meaning-based search
- 🤖 **LLM Synthesis** — combines both sources into a rich, accurate final answer

```
User Question
      ↓
 Query Analyzer  →  extracts entities & decides search type
      ↓
 ┌────────────┐     ┌─────────────┐
 │Graph Search│     │Vector Search│
 │  (Neo4j)   │     │  (Pinecone) │
 └─────┬──────┘     └──────┬──────┘
       └──────────┬─────────┘
                  ↓
           Answer Writer  →  Groq LLaMA 3
                  ↓
            Final Answer
```

---

## ✨ Features

| Feature | Description |
|---|---|
| 🧠 **Multi-Agent Pipeline** | 4 specialized LangGraph agents working in sequence |
| 🕸️ **Graph Search** | Cypher queries on Neo4j for relationship-based questions |
| 🔮 **Vector Search** | Semantic similarity search via Pinecone |
| ⚡ **Hybrid Search** | Combines both for complex questions |
| 🎯 **Smart Routing** | LLM decides which search type fits each question |
| 💬 **Chat Interface** | Dark stadium-themed UI with live pipeline visualizer |
| 📊 **Results Breakdown** | See raw Neo4j and Pinecone results per query |

---

## 📊 Knowledge Base

```
70  Players     across different eras (Messi, Salah, Ronaldinho, Maldini...)
17  Clubs       (Real Madrid, Liverpool, AC Milan, Barcelona...)
 8  Managers    (Klopp, Guardiola, Mourinho, Ferguson...)
10  Trophies    (Champions League, World Cup, Premier League...)
363 Relationships (PLAYS_FOR, MANAGES, WON)
```

---

## 🏗️ Project Structure

```
football-analytics/
├── backend/
│   ├── agents/
│   │   ├── query_analyzer.py   # extracts entities & decides search type
│   │   ├── graph_searcher.py   # queries Neo4j knowledge graph
│   │   ├── vector_searcher.py  # searches Pinecone vector store
│   │   └── answer_writer.py    # synthesizes final answer with Groq
│   ├── data/
│   │   └── football_data.json  # 70 players curated dataset
│   ├── state.py                # LangGraph AgentState TypedDict
│   ├── graph_db.py             # Neo4j FootballGraph helper class
│   ├── memory.py               # Pinecone vector store helper
│   ├── dataloader.py           # loads JSON → Neo4j + Pinecone
│   ├── graph.py                # LangGraph pipeline with conditional routing
│   └── main.py                 # FastAPI REST server
├── frontend/
│   └── src/
│       └── App.jsx             # React chat UI
├── .env.example
├── requirements.txt
└── README.md
```

---

## ⚙️ Tech Stack

### Backend
| Tool | Purpose |
|---|---|
| [LangGraph](https://github.com/langchain-ai/langgraph) | Multi-agent pipeline orchestration |
| [LangChain](https://python.langchain.com/) | LLM framework & integrations |
| [Groq](https://groq.com/) | LLaMA 3 ultra-fast inference |
| [Neo4j Aura](https://neo4j.com/cloud/aura/) | Cloud graph database |
| [Pinecone](https://www.pinecone.io/) | Vector database |
| [HuggingFace](https://huggingface.co/) | sentence-transformers embeddings |
| [FastAPI](https://fastapi.tiangolo.com/) | REST API server |

### Frontend
| Tool | Purpose |
|---|---|
| [React](https://react.dev/) + [Vite](https://vitejs.dev/) | UI framework |
| [Claude.ai](https://claude.ai) | 🎨 Frontend UI designed & built with Claude.ai |

---

## 🚀 Setup & Run

### Prerequisites
- Python 3.10+
- Node.js 18+
- Neo4j Aura free account → [console.neo4j.io](https://console.neo4j.io)
- Pinecone free account → [pinecone.io](https://pinecone.io)
- Groq API key → [console.groq.com](https://console.groq.com)

### 1 — Clone the repo
```bash
git clone https://github.com/omarwaleed09/football-analytics.git
cd football-analytics
```

### 2 — Create virtual environment
```bash
python -m venv venv

# Windows
venv\Scripts\activate

# Mac/Linux
source venv/bin/activate
```

### 3 — Install dependencies
```bash
pip install -r requirements.txt
```

### 4 — Configure environment variables
Create a `.env` file in the root directory:
```env
GROQ_API_KEY=your_groq_api_key
PINECONE_API_KEY=your_pinecone_api_key
NEO4J_URI=neo4j+ssc://xxxxxxxx.databases.neo4j.io
NEO4J_USERNAME=neo4j
NEO4J_PASSWORD=your_neo4j_password
```

### 5 — Create Pinecone index
Go to your Pinecone dashboard and create an index:
```
Name:       football-memory
Dimensions: 768
Metric:     cosine
```

### 6 — Load data into Neo4j & Pinecone
```bash
python -m backend.dataloader
```
This populates both databases with all 70 players, 17 clubs, 8 managers, and 363 relationships.

### 7 — Run the backend
```bash
uvicorn backend.main:api --reload --port 8000
```

### 8 — Run the frontend
```bash
cd frontend
npm install
npm run dev
```

### 9 — Open the app
```
http://localhost:5173
```

---

## 🤖 Agent Pipeline

### Agent 1 — Query Analyzer 🧠
Reads the user question, extracts named entities (players, clubs, managers), and decides the search strategy:

| Search Type | When |
|---|---|
| `graph` | Relationship & connection questions |
| `vector` | Style, description & comparison questions |
| `both` | Complex questions needing facts AND context |

### Agent 2 — Graph Searcher 🕸️
Runs the right Cypher query on Neo4j based on the question type:

```
find_teammates()       → who played together at the same club
find_player_clubs()    → which clubs did a player play for
find_club_players()    → which players played for a club
find_manager_players() → which players played under a manager
shortest_path()        → connection between two players
search_node()          → general info about any entity
```

### Agent 3 — Vector Searcher 🔮
Searches Pinecone using semantic similarity to retrieve relevant player profiles, club descriptions, and contextual information.

### Agent 4 — Answer Writer ✍️
Combines graph results + vector results and sends both to Groq LLaMA 3 to generate a rich, journalist-style final answer.

---

## 💬 Example Questions

```
"Who are the teammates of Mohamed Salah?"
"Which clubs did Zlatan Ibrahimovic play for?"
"Who did Jurgen Klopp manage throughout his career?"
"What makes Pep Guardiola's tactical style unique?"
"Which players played under Sir Alex Ferguson?"
"Connect Ronaldinho to Mohamed Salah"
"Compare Messi and Ronaldo's playing styles"
```

---

## ⚠️ Known Limitations

> **Player connections (Six Degrees)** — The shortest path feature currently returns any graph connection including shared trophies (e.g. Salah and Ronaldinho both won the Champions League), rather than tracing strictly through real teammate chains. Pre-computing a `TEAMMATE_OF` relationship with time-overlap validation is needed for accurate Six Degrees results. This is the top priority for **v1.1**.

> **Data scope** — The dataset covers 70 famous players across different eras. Less prominent players or very recent transfers may not be included.

---


## 📝 What I Learned

- Designing and implementing **Graph RAG** systems combining structured graph data with semantic vector search
- Building **multi-agent LangGraph pipelines** with conditional routing between agents
- Writing **Neo4j Cypher queries** for graph traversal, relationship queries, and shortest path algorithms
- **Hybrid search architecture** — understanding when graph search outperforms vector search and vice versa
- Modeling a **knowledge graph schema** for football entities and relationships
- Integrating **FastAPI** as the serving layer for a LangGraph pipeline
- End-to-end AI system design from data ingestion to frontend delivery

---

## 🙏 Acknowledgements

- 🎨 Frontend UI designed and built with **[Claude.ai](https://claude.ai)**
- ⚡ LLM inference powered by **[Groq](https://groq.com/)**
- 🕸️ Graph database by **[Neo4j](https://neo4j.com/)**
- 🔮 Vector search by **[Pinecone](https://pinecone.io/)**
- 🤗 Embeddings by **[HuggingFace](https://huggingface.co/)**

---

## 👤 Author

**Omar Waleed**    ||   omarwaleed94@outlook.com

[![GitHub](https://img.shields.io/badge/GitHub-omarwaleed09-black?style=flat&logo=github)](https://github.com/omarwaleed09)

---

<p align="center">Built with ⚽ and a lot of ☕</p>
