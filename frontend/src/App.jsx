import { useState, useEffect } from "react";
import "./App.css";
import Voice from "./Voice";

const API = "http://localhost:8000";

function showSources(sources = []) {
  const names = sources.map(
    (s) => `${s.source} p.${s.page}`
  );

  return [...new Set(names)].join(" · ");
}

function App() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [agentMode, setAgentMode] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [piecesCount, setPiecesCount] = useState(0);

  // Get the number of note pieces when the page opens
  useEffect(() => {
    async function getNotesCount() {
      try {
        const res = await fetch(API);

        if (!res.ok) throw new Error("Could not get notes count");

        const data = await res.json();
        setPiecesCount(data.pieces ?? 0);
      } catch (error) {
        console.error("Notes count error:", error);
      }
    }

    getNotesCount();
  }, []);

  function addMessage(msg) {
    setMessages((old) => [...old, msg]);
  }

  // Ask a question
  async function askQuestion() {
    if (!question.trim() || loading) return;

    const myQuestion = question.trim();

    addMessage({ role: "user", text: myQuestion });
    setQuestion("");
    setLoading(true);

    try {
      const res = await fetch(`${API}/${agentMode ? "agent" : "ask"}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ question: myQuestion }),
      });

      if (!res.ok) throw new Error("Server error");

      const data = await res.json();

      addMessage({ 
        role: "bot", 
        text: data.answer, sources: data.sources, steps: data.steps 
      });
    } catch {
      addMessage({
        role: "bot",
        text: "Oops! Something went wrong. Check whether the backend is running.",
      });
    } finally {
      setLoading(false);
    }
  }

  // Upload PDF
  async function uploadPdf(e) {
    const file = e.target.files[0];

    if (!file) return;

    if (file.type !== "application/pdf") {
      addMessage({
        role: "bot",
        text: "Please select a valid PDF file.",
      });
      e.target.value = "";
      return;
    }

    const form = new FormData();
    form.append("file", file);

    setLoading(true);

    try {
      const res = await fetch(`${API}/upload`, {
        method: "POST",
        body: form,
      });

      if (!res.ok) throw new Error("Upload error");

      const data = await res.json();

      addMessage({
        role: "bot",
        text: data.message || "PDF uploaded successfully!",
      });

      // Refresh the note pieces count after uploading
      const countRes = await fetch(API);

      if (countRes.ok) {
        const countData = await countRes.json();
        setPiecesCount(countData.pieces ?? 0);
      }
    } catch {
      addMessage({
        role: "bot",
        text: "Upload failed. Check your backend and try again.",
      });
    } finally {
      setLoading(false);
      e.target.value = "";
    }
  }

  // Clear chat
  function clearChat() {
    setMessages([]);
  }

  return (
    <div className={`app ${darkMode ? "dark" : ""}`}>
      <div className="header">
        <h1>📚 Ask My Notes</h1>
        <div className="top">
          <label className="mode">
            <input
              type="checkbox"
              checked={agentMode}
              onChange={(e) => setAgentMode(e.target.checked)}
            />
            🤖 Agent mode
          </label>
          <Voice />
        </div>

        <button
          className="theme-btn"
          onClick={() => setDarkMode(!darkMode)}
        >
          {darkMode ? "☀️ Light Mode" : "🌙 Dark Mode"}
        </button>
      </div>

      <p className="notes-count">
        📝 {piecesCount} pieces in your notes
      </p>

      <div className="chat">
        {messages.length === 0 && (
          <p className="hint">
            Ask anything about your notes 👇
          </p>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role}`}>
            <p>{m.text}</p>

            {m.sources && <small>📄 {showSources(m.sources)}</small>}
            {m.steps?.length > 0 && <small>🛠 {m.steps.join(" → ")}</small>}
          </div>
        ))}

        {loading && (
          <div className="msg bot">
            Thinking……… 🤔🤔🤔
          </div>
        )}
      </div>

      <div className="ask-box">
        <label className="upload">
          📎 PDF
          <input
            type="file"
            accept=".pdf,application/pdf"
            hidden
            onChange={uploadPdf}
            disabled={loading}
          />
        </label>

        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) =>
            e.key === "Enter" && askQuestion()
          }
          placeholder="Type your question..."
          disabled={loading}
        />

        <button
          onClick={askQuestion}
          disabled={loading || !question.trim()}
        >
          Ask
        </button>

        <button
          className="clear-btn"
          onClick={clearChat}
          disabled={loading || messages.length === 0}
        >
          Clear
        </button>
      </div>
    </div>
  );
}

export default App;
