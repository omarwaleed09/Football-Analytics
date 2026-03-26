import { useState, useRef, useEffect } from "react";

const API_URL = "http://localhost:8000";

const EXAMPLE_QUESTIONS = [
  "Who are the teammates of Mohamed Salah?",
  "Which clubs did Zlatan Ibrahimovic play for?",
  "Who did Jurgen Klopp manage?",
  "Connect Ronaldinho to Mohamed Salah",
  "What makes Pep Guardiola's style unique?",
  "Which players played under Sir Alex Ferguson?",
];

const PIPELINE_STEPS = [
  { id: "analyze_query",   label: "Query Analyzer",   icon: "🧠", desc: "Extracts entities & decides search type" },
  { id: "graph_search",    label: "Graph Searcher",    icon: "🕸️", desc: "Queries Neo4j knowledge graph" },
  { id: "vector_search",   label: "Vector Searcher",   icon: "🔮", desc: "Searches Pinecone semantic index" },
  { id: "generate_answer", label: "Answer Writer",     icon: "✍️", desc: "Synthesizes final answer with Groq LLM" },
];

function PipelineVisualizer({ searchType, isLoading, isDone }) {
  const activeSteps = () => {
    if (!searchType && !isLoading) return [];
    if (isLoading) return ["analyze_query", "graph_search", "vector_search", "generate_answer"];
    if (searchType === "graph")  return ["analyze_query", "graph_search", "generate_answer"];
    if (searchType === "vector") return ["analyze_query", "vector_search", "generate_answer"];
    return ["analyze_query", "graph_search", "vector_search", "generate_answer"];
  };

  const steps = activeSteps();

  return (
    <div className="pipeline">
      <div className="pipeline-title">⚡ Agent Pipeline</div>
      <div className="pipeline-steps">
        {PIPELINE_STEPS.map((step, i) => {
          const isActive = steps.includes(step.id);
          const isPulsing = isLoading && isActive;
          const isComplete = isDone && isActive;
          return (
            <div key={step.id} className={`pipeline-step ${isActive ? "active" : "inactive"} ${isPulsing ? "pulsing" : ""} ${isComplete ? "complete" : ""}`}>
              <div className="step-icon">{step.icon}</div>
              <div className="step-info">
                <div className="step-label">{step.label}</div>
                <div className="step-desc">{step.desc}</div>
              </div>
              {isComplete && <div className="step-check">✓</div>}
              {isPulsing && <div className="step-pulse" />}
              {i < PIPELINE_STEPS.length - 1 && (
                <div className={`step-connector ${isActive ? "active" : ""}`} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SearchTypeBadge({ type }) {
  if (!type) return null;
  const config = {
    graph:  { label: "Graph Search",  color: "#00ff88", icon: "🕸️" },
    vector: { label: "Vector Search", color: "#00cfff", icon: "🔮" },
    both:   { label: "Hybrid Search", color: "#ff9f00", icon: "⚡" },
  };
  const c = config[type] || config.both;
  return (
    <span className="badge" style={{ borderColor: c.color, color: c.color }}>
      {c.icon} {c.label}
    </span>
  );
}

function ResultsBreakdown({ graphResults, vectorResults, searchType }) {
  const [open, setOpen] = useState(false);
  if (!graphResults && !vectorResults) return null;
  return (
    <div className="breakdown">
      <button className="breakdown-toggle" onClick={() => setOpen(!open)}>
        {open ? "▼" : "▶"} View Raw Results
      </button>
      {open && (
        <div className="breakdown-panels">
          {(searchType === "graph" || searchType === "both") && graphResults && (
            <div className="breakdown-panel graph-panel">
              <div className="panel-header">🕸️ Graph Results (Neo4j)</div>
              <pre className="panel-content">{graphResults}</pre>
            </div>
          )}
          {(searchType === "vector" || searchType === "both") && vectorResults && (
            <div className="breakdown-panel vector-panel">
              <div className="panel-header">🔮 Vector Results (Pinecone)</div>
              <pre className="panel-content">{vectorResults}</pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Message({ msg }) {
  if (msg.role === "user") {
    return (
      <div className="msg msg-user">
        <div className="msg-bubble user-bubble">
          <span className="msg-text">{msg.content}</span>
        </div>
        <div className="msg-avatar user-avatar">⚽</div>
      </div>
    );
  }

  if (msg.role === "loading") {
    return (
      <div className="msg msg-ai">
        <div className="msg-avatar ai-avatar">🤖</div>
        <div className="msg-bubble ai-bubble loading-bubble">
          <div className="typing-dots">
            <span /><span /><span />
          </div>
          <span className="loading-text">Analyzing your question...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="msg msg-ai">
      <div className="msg-avatar ai-avatar">🤖</div>
      <div className="msg-content">
        <div className="msg-meta">
          <SearchTypeBadge type={msg.searchType} />
          {msg.entities?.length > 0 && (
            <div className="entities">
              {msg.entities.map(e => (
                <span key={e} className="entity-tag">{e}</span>
              ))}
            </div>
          )}
        </div>
        <div className="msg-bubble ai-bubble">
          <p className="msg-text">{msg.content}</p>
        </div>
        <ResultsBreakdown
          graphResults={msg.graphResults}
          vectorResults={msg.vectorResults}
          searchType={msg.searchType}
        />
      </div>
    </div>
  );
}

export default function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [currentSearchType, setCurrentSearchType] = useState(null);
  const [isDone, setIsDone] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendQuestion = async (question) => {
    if (!question.trim() || isLoading) return;

    setMessages(prev => [...prev, { role: "user", content: question }]);
    setMessages(prev => [...prev, { role: "loading" }]);
    setIsLoading(true);
    setIsDone(false);
    setCurrentSearchType(null);
    setInput("");

    try {
      const res = await fetch(`${API_URL}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Something went wrong");

      setCurrentSearchType(data.search_type);
      setIsDone(true);

      setMessages(prev => {
        const filtered = prev.filter(m => m.role !== "loading");
        return [...filtered, {
          role: "ai",
          content: data.final_answer,
          searchType: data.search_type,
          entities: data.entities,
          graphResults: data.graph_results,
          vectorResults: data.vector_results,
        }];
      });

    } catch (err) {
      setMessages(prev => {
        const filtered = prev.filter(m => m.role !== "loading");
        return [...filtered, {
          role: "ai",
          content: `❌ Error: ${err.message}`,
          searchType: null,
          entities: [],
        }];
      });
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendQuestion(input);
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@400;500;600;700&family=Inter:wght@300;400;500&family=JetBrains+Mono:wght@400;500&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        :root {
          --bg:       #080d0a;
          --bg2:      #0d1510;
          --bg3:      #111a14;
          --border:   rgba(0,255,136,0.12);
          --green:    #00ff88;
          --green2:   #00cc6a;
          --cyan:     #00cfff;
          --orange:   #ff9f00;
          --text:     #e8f5ee;
          --text2:    #8aab95;
          --text3:    #4d6b57;
          --font-head: 'Rajdhani', sans-serif;
          --font-body: 'Inter', sans-serif;
          --font-mono: 'JetBrains Mono', monospace;
        }

        html, body, #root { height: 100%; background: var(--bg); color: var(--text); font-family: var(--font-body); }

        .app {
          display: grid;
          grid-template-columns: 300px 1fr;
          grid-template-rows: 60px 1fr;
          height: 100vh;
          overflow: hidden;
        }

        /* TOPBAR */
        .topbar {
          grid-column: 1 / -1;
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 0 24px;
          background: var(--bg2);
          border-bottom: 1px solid var(--border);
          position: relative;
        }
        .topbar::after {
          content: '';
          position: absolute;
          bottom: 0; left: 0; right: 0; height: 1px;
          background: linear-gradient(90deg, transparent, var(--green), transparent);
          opacity: 0.3;
        }
        .topbar-logo {
          font-family: var(--font-head);
          font-size: 24px;
          font-weight: 700;
          letter-spacing: 2px;
          color: var(--green);
          text-transform: uppercase;
        }
        .topbar-logo span { color: var(--text2); font-weight: 400; }
        .topbar-sub {
          font-size: 10px;
          color: var(--text3);
          letter-spacing: 1px;
          text-transform: uppercase;
          border-left: 1px solid var(--border);
          padding-left: 14px;
        }
        .topbar-status {
          margin-left: auto;
          display: flex;
          align-items: center;
          gap: 7px;
          font-size: 11px;
          color: var(--green2);
          font-family: var(--font-mono);
        }
        .live-dot {
          width: 7px; height: 7px;
          background: var(--green);
          border-radius: 50%;
          animation: blink 2s infinite;
        }
        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }

        /* SIDEBAR */
        .sidebar {
          background: var(--bg2);
          border-right: 1px solid var(--border);
          display: flex;
          flex-direction: column;
          gap: 20px;
          padding: 20px 14px;
          overflow-y: auto;
        }
        .sidebar::-webkit-scrollbar { width: 3px; }
        .sidebar::-webkit-scrollbar-thumb { background: var(--border); }

        .section-title {
          font-family: var(--font-head);
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 2.5px;
          color: var(--text3);
          text-transform: uppercase;
          padding-bottom: 8px;
          border-bottom: 1px solid var(--border);
          margin-bottom: 4px;
        }

        /* PIPELINE */
        .pipeline { display: flex; flex-direction: column; gap: 8px; }
        .pipeline-steps { display: flex; flex-direction: column; gap: 3px; }
        .pipeline-step {
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 9px 10px;
          border-radius: 7px;
          border: 1px solid transparent;
          position: relative;
          transition: all 0.3s;
        }
        .pipeline-step.inactive { opacity: 0.25; }
        .pipeline-step.active { border-color: var(--border); background: rgba(0,255,136,0.03); }
        .pipeline-step.pulsing {
          border-color: rgba(0,255,136,0.35);
          background: rgba(0,255,136,0.07);
          animation: glow 1.4s infinite;
        }
        .pipeline-step.complete { border-color: rgba(0,255,136,0.18); background: rgba(0,255,136,0.04); }
        @keyframes glow {
          0%, 100% { box-shadow: none; }
          50% { box-shadow: 0 0 14px rgba(0,255,136,0.12); }
        }
        .step-icon { font-size: 16px; flex-shrink: 0; }
        .step-info { flex: 1; min-width: 0; }
        .step-label { font-family: var(--font-head); font-size: 12px; font-weight: 600; color: var(--text); }
        .step-desc { font-size: 9px; color: var(--text3); margin-top: 1px; }
        .step-check { font-size: 11px; color: var(--green); font-weight: bold; }
        .step-pulse {
          position: absolute; right: 10px;
          width: 7px; height: 7px;
          background: var(--green);
          border-radius: 50%;
          animation: blink 0.8s infinite;
        }
        .step-connector {
          position: absolute;
          left: 19px; bottom: -5px;
          width: 1px; height: 5px;
          background: var(--border);
        }
        .step-connector.active { background: rgba(0,255,136,0.25); }

        /* STATS */
        .stats { display: flex; flex-direction: column; gap: 6px; }
        .stat-row { display: flex; justify-content: space-between; align-items: center; padding: 5px 0; }
        .stat-label { font-size: 11px; color: var(--text3); }
        .stat-val { font-family: var(--font-mono); font-size: 12px; color: var(--green); }

        /* EXAMPLES */
        .examples { display: flex; flex-direction: column; gap: 6px; }
        .example-btn {
          background: transparent;
          border: 1px solid var(--border);
          color: var(--text2);
          padding: 7px 10px;
          border-radius: 6px;
          font-size: 10.5px;
          font-family: var(--font-body);
          text-align: left;
          cursor: pointer;
          transition: all 0.2s;
          line-height: 1.4;
        }
        .example-btn:hover {
          border-color: rgba(0,255,136,0.3);
          color: var(--text);
          background: rgba(0,255,136,0.04);
        }

        /* MAIN */
        .main {
          display: flex;
          flex-direction: column;
          overflow: hidden;
          background: radial-gradient(ellipse at 15% 15%, rgba(0,255,136,0.025) 0%, transparent 55%),
                      radial-gradient(ellipse at 85% 85%, rgba(0,207,255,0.015) 0%, transparent 55%),
                      var(--bg);
        }

        /* EMPTY */
        .empty {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 14px;
          padding: 40px;
          text-align: center;
        }
        .empty-icon {
          font-size: 56px;
          filter: drop-shadow(0 0 24px rgba(0,255,136,0.25));
          animation: float 3s ease-in-out infinite;
        }
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
        .empty-title {
          font-family: var(--font-head);
          font-size: 30px;
          font-weight: 700;
          letter-spacing: 3px;
          color: var(--green);
          text-transform: uppercase;
        }
        .empty-sub { font-size: 13px; color: var(--text3); max-width: 380px; line-height: 1.7; }

        /* MESSAGES */
        .messages {
          flex: 1;
          overflow-y: auto;
          padding: 24px 28px;
          display: flex;
          flex-direction: column;
          gap: 22px;
        }
        .messages::-webkit-scrollbar { width: 3px; }
        .messages::-webkit-scrollbar-thumb { background: var(--border); }

        .msg { display: flex; align-items: flex-start; gap: 10px; }
        .msg-user { flex-direction: row-reverse; }
        .msg-avatar {
          width: 34px; height: 34px;
          border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          font-size: 15px;
          flex-shrink: 0;
          border: 1px solid var(--border);
        }
        .user-avatar { background: rgba(0,255,136,0.08); border-color: rgba(0,255,136,0.25); }
        .ai-avatar   { background: rgba(0,207,255,0.08); border-color: rgba(0,207,255,0.2); }

        .msg-bubble {
          max-width: 640px;
          padding: 12px 16px;
          border-radius: 12px;
          font-size: 13.5px;
          line-height: 1.75;
        }
        .user-bubble {
          background: rgba(0,255,136,0.07);
          border: 1px solid rgba(0,255,136,0.18);
          color: var(--text);
          border-top-right-radius: 3px;
        }
        .ai-bubble {
          background: var(--bg3);
          border: 1px solid var(--border);
          color: var(--text);
          border-top-left-radius: 3px;
        }
        .loading-bubble {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 16px;
        }
        .typing-dots { display: flex; gap: 4px; }
        .typing-dots span {
          width: 5px; height: 5px;
          background: var(--green);
          border-radius: 50%;
          animation: dot 1.2s infinite;
        }
        .typing-dots span:nth-child(2) { animation-delay: 0.2s; }
        .typing-dots span:nth-child(3) { animation-delay: 0.4s; }
        @keyframes dot {
          0%, 100% { opacity: 0.3; transform: translateY(0); }
          50% { opacity: 1; transform: translateY(-3px); }
        }
        .loading-text { font-size: 12px; color: var(--text3); font-style: italic; }

        .msg-content { display: flex; flex-direction: column; gap: 7px; max-width: 660px; }
        .msg-meta { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }

        .badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 2px 9px;
          border-radius: 20px;
          border: 1px solid;
          font-size: 10px;
          font-family: var(--font-mono);
          letter-spacing: 0.3px;
        }

        .entities { display: flex; gap: 5px; flex-wrap: wrap; }
        .entity-tag {
          padding: 2px 7px;
          background: rgba(255,159,0,0.08);
          border: 1px solid rgba(255,159,0,0.22);
          border-radius: 4px;
          font-size: 10px;
          color: var(--orange);
          font-family: var(--font-mono);
        }

        .breakdown { margin-top: 2px; }
        .breakdown-toggle {
          background: transparent;
          border: 1px solid var(--border);
          color: var(--text3);
          padding: 3px 9px;
          border-radius: 4px;
          font-size: 10px;
          cursor: pointer;
          font-family: var(--font-mono);
          transition: all 0.2s;
        }
        .breakdown-toggle:hover { color: var(--text); border-color: rgba(0,255,136,0.2); }
        .breakdown-panels { display: flex; flex-direction: column; gap: 7px; margin-top: 7px; }
        .breakdown-panel { border-radius: 7px; overflow: hidden; border: 1px solid var(--border); }
        .panel-header { padding: 5px 11px; font-size: 10px; font-family: var(--font-mono); letter-spacing: 1px; }
        .graph-panel .panel-header  { background: rgba(0,255,136,0.06); color: var(--green2); }
        .vector-panel .panel-header { background: rgba(0,207,255,0.06); color: var(--cyan); }
        .panel-content {
          padding: 10px;
          font-size: 10.5px;
          font-family: var(--font-mono);
          color: var(--text2);
          white-space: pre-wrap;
          word-break: break-word;
          background: var(--bg);
          max-height: 180px;
          overflow-y: auto;
          line-height: 1.6;
        }

        /* INPUT */
        .input-area {
          padding: 14px 28px 20px;
          border-top: 1px solid var(--border);
          background: var(--bg2);
        }
        .input-form { display: flex; gap: 9px; align-items: flex-end; }
        .input-wrap {
          flex: 1;
          border: 1px solid var(--border);
          border-radius: 11px;
          background: var(--bg3);
          transition: border-color 0.2s, box-shadow 0.2s;
        }
        .input-wrap:focus-within {
          border-color: rgba(0,255,136,0.35);
          box-shadow: 0 0 18px rgba(0,255,136,0.04);
        }
        .input-field {
          width: 100%;
          background: transparent;
          border: none;
          outline: none;
          color: var(--text);
          font-family: var(--font-body);
          font-size: 13.5px;
          padding: 13px 15px;
          resize: none;
          min-height: 48px;
          max-height: 110px;
        }
        .input-field::placeholder { color: var(--text3); }
        .send-btn {
          width: 48px; height: 48px;
          border-radius: 11px;
          border: 1px solid rgba(0,255,136,0.25);
          background: rgba(0,255,136,0.08);
          color: var(--green);
          font-size: 18px;
          cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          transition: all 0.2s;
          flex-shrink: 0;
        }
        .send-btn:hover:not(:disabled) {
          background: rgba(0,255,136,0.16);
          border-color: var(--green);
          box-shadow: 0 0 14px rgba(0,255,136,0.18);
          transform: translateY(-1px);
        }
        .send-btn:disabled { opacity: 0.35; cursor: not-allowed; transform: none; }
        .input-hint { font-size: 10px; color: var(--text3); margin-top: 7px; text-align: center; letter-spacing: 0.3px; }
      `}</style>

      <div className="app">
        {/* TOPBAR */}
        <div className="topbar">
          <div className="topbar-logo">⚽ Football<span>Graph</span></div>
          <div className="topbar-sub">Graph RAG · Neo4j · LangGraph · Groq LLM</div>
          <div className="topbar-status">
            <div className="live-dot" />
            System Online
          </div>
        </div>

        {/* SIDEBAR */}
        <div className="sidebar">
          <div className="pipeline">
            <div className="section-title">⚡ Agent Pipeline</div>
            <div className="pipeline-steps">
              {PIPELINE_STEPS.map((step, i) => {
                const active = isLoading || isDone;
                const steps = (() => {
                  if (!currentSearchType && !isLoading) return [];
                  if (isLoading) return ["analyze_query", "graph_search", "vector_search", "generate_answer"];
                  if (currentSearchType === "graph")  return ["analyze_query", "graph_search", "generate_answer"];
                  if (currentSearchType === "vector") return ["analyze_query", "vector_search", "generate_answer"];
                  return ["analyze_query", "graph_search", "vector_search", "generate_answer"];
                })();
                const isActive   = steps.includes(step.id);
                const isPulsing  = isLoading && isActive;
                const isComplete = isDone && isActive;
                return (
                  <div key={step.id} className={`pipeline-step ${isActive ? "active" : "inactive"} ${isPulsing ? "pulsing" : ""} ${isComplete ? "complete" : ""}`}>
                    <div className="step-icon">{step.icon}</div>
                    <div className="step-info">
                      <div className="step-label">{step.label}</div>
                      <div className="step-desc">{step.desc}</div>
                    </div>
                    {isComplete && <div className="step-check">✓</div>}
                    {isPulsing  && <div className="step-pulse" />}
                    {i < PIPELINE_STEPS.length - 1 && <div className={`step-connector ${isActive ? "active" : ""}`} />}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="stats">
            <div className="section-title">📊 Knowledge Base</div>
            {[
              ["Players", "70"], ["Clubs", "17"], ["Managers", "8"],
              ["Trophies", "10"], ["Relationships", "363"],
            ].map(([label, val]) => (
              <div key={label} className="stat-row">
                <span className="stat-label">{label}</span>
                <span className="stat-val">{val}</span>
              </div>
            ))}
          </div>

          <div className="examples">
            <div className="section-title">💡 Try Asking</div>
            {EXAMPLE_QUESTIONS.map(q => (
              <button key={q} className="example-btn" onClick={() => sendQuestion(q)}>
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* MAIN */}
        <div className="main">
          {messages.length === 0 ? (
            <div className="empty">
              <div className="empty-icon">⚽</div>
              <div className="empty-title">Football Analytics</div>
              <div className="empty-sub">
                Ask anything about players, clubs, managers, and their connections.
                Powered by Neo4j graph database and semantic vector search.
              </div>
            </div>
          ) : (
            <div className="messages">
              {messages.map((msg, i) => <Message key={i} msg={msg} />)}
              <div ref={bottomRef} />
            </div>
          )}

          <div className="input-area">
            <form className="input-form" onSubmit={handleSubmit}>
              <div className="input-wrap">
                <textarea
                  ref={inputRef}
                  className="input-field"
                  placeholder="Ask about players, clubs, connections... (e.g. Who did Klopp manage?)"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSubmit(e); }
                  }}
                  rows={1}
                />
              </div>
              <button className="send-btn" type="submit" disabled={isLoading || !input.trim()}>
                {isLoading ? "⏳" : "➤"}
              </button>
            </form>
            <div className="input-hint">Enter to send · Shift+Enter for new line</div>
          </div>
        </div>
      </div>
    </>
  );
}