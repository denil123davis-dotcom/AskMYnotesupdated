import { useState, useEffect, useRef } from "react";
import "./App.css";
import Voice from "./Voice";
const API = "http://localhost:8000";
function showSources(sources = []) {
 const names = sources.map((s) => `${s.source} p.${s.page}`);
 return [...new Set(names)].join(" · ");
}
function createSession() {
 return {
 id: Date.now().toString(),
 title: "New Chat",
 messages: [],
 };
}
function App() {
 const [sessions, setSessions] = useState(() => {
 try {
 const saved = localStorage.getItem("ask_notes_sessions");
 const parsed = saved ? JSON.parse(saved) : [];
 return parsed.length > 0 ? parsed : [createSession()];
 } catch {
 return [createSession()];
 }
 });
 const [activeId, setActiveId] = useState(() => {
 try {
 const saved = localStorage.getItem("ask_notes_sessions");
 const parsed = saved ? JSON.parse(saved) : [];
 return parsed.length > 0 ? parsed[0].id : null;
 } catch {
 return null;
 }
 });
 const [question, setQuestion] = useState("");
 const [loading, setLoading] = useState(false);
 const [agentMode, setAgentMode] = useState(false);
 const [darkMode, setDarkMode] = useState(false);
 const [sidebarOpen, setSidebarOpen] = useState(true);
 const [piecesCount, setPiecesCount] = useState(0);
 const chatEndRef = useRef(null);
 const currentSession =
 sessions.find((s) => s.id === activeId) || sessions[0];
 const messages = currentSession?.messages || [];
 useEffect(() => {
 if (!activeId && sessions.length > 0) {
 setActiveId(sessions[0].id);
 }
 }, [activeId, sessions]);
 useEffect(() => {
 try {
 localStorage.setItem("ask_notes_sessions", JSON.stringify(sessions));
 } catch (err) {
 console.error("Failed to save sessions:", err);
 }
 }, [sessions]);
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
 useEffect(() => {
 document.body.classList.toggle("dark", darkMode);
 }, [darkMode]);
 useEffect(() => {
 chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
 }, [messages, loading]);
 function addMessageToCurrent(msg) {
 setSessions((prev) =>
 prev.map((session) => {
 if (session.id !== currentSession.id) return session;
 const isFirstUserMsg =
 session.messages.length === 0 && msg.role === "user";
 return {
 ...session,
 title: isFirstUserMsg
 ? msg.text.slice(0, 32) + (msg.text.length > 32 ? "..." : "")
 : session.title,
 messages: [...session.messages, msg],
 };
 })
 );
 }
 function handleNewChat() {
 if (loading || messages.length === 0) return;
 const fresh = createSession();
 setSessions((prev) => [fresh, ...prev]);
 setActiveId(fresh.id);
 setQuestion("");
 }
 function handleDeleteChat(e, id) {
 e.stopPropagation();
 const filtered = sessions.filter((s) => s.id !== id);
 if (filtered.length === 0) {
 const fresh = createSession();
 setSessions([fresh]);
 setActiveId(fresh.id);
 } else {
 setSessions(filtered);
 if (id === currentSession.id) {
 setActiveId(filtered[0].id);
 }
 }
 }
 async function askQuestion(customText) {
 const textToSend = (
 typeof customText === "string" ? customText : question
 ).trim();
 if (!textToSend || loading) return;
 addMessageToCurrent({ role: "user", text: textToSend });
 setQuestion("");
 setLoading(true);
 try {
 const res = await fetch(`${API}/${agentMode ? "agent" : "ask"}`, {
 method: "POST",
 headers: {
 "Content-Type": "application/json",
 },
 body: JSON.stringify({ question: textToSend }),
 });
 if (!res.ok) throw new Error("Server error");
 const data = await res.json();
 addMessageToCurrent({
 role: "bot",
 text: data.answer,
 sources: data.sources,
 steps: data.steps,
 });
 } catch {
 addMessageToCurrent({
 role: "bot",
 text: "Oops! Something went wrong. Check whether the backend is running.",
 });
 } finally {
 setLoading(false);
 }
 }
 async function uploadPdf(e) {
 const file = e.target.files[0];
 if (!file) return;
 if (file.type !== "application/pdf") {
 addMessageToCurrent({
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
 addMessageToCurrent({
 role: "bot",
 text: data.message || `Uploaded "${file.name}" successfully!`,
 });
 const countRes = await fetch(API);
 if (countRes.ok) {
 const countData = await countRes.json();
 setPiecesCount(countData.pieces ?? 0);
 }
 } catch {
 addMessageToCurrent({
 role: "bot",
 text: "Upload failed. Check your backend and try again.",
 });
 } finally {
 setLoading(false);
 e.target.value = "";
 }
 }
 return (
 <div className={`layout ${darkMode ? "dark" : ""}`}>
 {/* Left Sidebar */}
 <aside className={`sidebar ${sidebarOpen ? "open" : "closed"}`}>
 <div className="sidebar-top">
 <button
 className="new-chat-btn"
 onClick={handleNewChat}
 disabled={loading}
 >
 <span>＋</span> New chat
 </button>
 </div>
 <div className="sidebar-section-label">Recent chats</div>
 <div className="session-list">
 {sessions.map((s) => (
 <div
 key={s.id}
 className={`session-item ${
 s.id === currentSession?.id ? "active" : ""
 }`}
 onClick={() => setActiveId(s.id)}
 >
 <span className="session-title"> {s.title}</span>
 <button
 className="delete-session-btn"
 title="Delete chat"
 onClick={(e) => handleDeleteChat(e, s.id)}
 >
 ✕
 </button>
 </div>
 ))}
 </div>
 <div className="sidebar-footer">
 <div className="notes-pill">
 <strong>{piecesCount}</strong> note chunks indexed
 </div>
 <button
 className="sidebar-theme-btn"
 onClick={() => setDarkMode(!darkMode)}
 >
 {darkMode ? " Light Mode" : " Dark Mode"}
 </button>
 </div>
 </aside>
 {/* Main Workspace */}
 <main className="workspace">
 <header className="topbar">
 <div className="topbar-left">
 <button
 className="icon-btn"
 onClick={() => setSidebarOpen(!sidebarOpen)}
 title="Toggle sidebar"
 >
 ☰
 </button>
 <span className="brand-title"> Ask My Notes</span>
 </div>
 <div className="topbar-right">
 <label className="mode-pill">
 <input
 type="checkbox"
 checked={agentMode}
 onChange={(e) => setAgentMode(e.target.checked)}
 />
 Agent
 </label>
 <Voice />
 </div>
 </header>
 <div className="chat-scroll">
 <div className="chat-container">
 {messages.length === 0 ? (
 <div className="welcome-screen">
 <div className="welcome-badge"> Personal Knowledge AI</div>
 <h2>How can I help with your notes today?</h2>
 <p>
 You currently have <strong>{piecesCount}</strong> indexed
 note pieces ready. Upload a PDF or ask a question below.
 </p>
 <div className="suggestion-grid">
 <button
 className="suggestion-card"
 onClick={() =>
 askQuestion("Summarize the key points from my notes")
 }
 >
 <strong>Summarize notes</strong>
 <span>Get a quick overview of main topics</span>
 </button>
 <button
 className="suggestion-card"
 onClick={() =>
 askQuestion("What are the most important definitions?")
 }
 >
 <strong>Key definitions</strong>
 <span>Extract core terms and explanations</span>
 </button>
 <button
 className="suggestion-card"
 onClick={() =>
 askQuestion("Create 5 quiz questions from my notes")
 }
 >
 <strong>Quiz me</strong>
 <span>Test my understanding of the material</span>
 </button>
 </div>
 </div>
 ) : (
 messages.map((m, i) => (
 <div key={i} className={`message-row ${m.role}`}>
 {m.role === "bot" && <div className="avatar bot"> </div>}
 <div className={`bubble ${m.role}`}>
 <p>{m.text}</p>
 {m.sources && (
 <div className="meta-tag">
 {showSources(m.sources)}
 </div>
 )}
 {m.steps?.length > 0 && (
 <div className="meta-tag">
 🛠 {m.steps.join(" → ")}
 </div>
 )}
 </div>
 </div>
 ))
 )}
 {loading && (
 <div className="message-row bot">
 <div className="avatar bot"> </div>
 <div className="bubble bot typing">
 <span></span>
 <span></span>
 <span></span>
 </div>
 </div>
 )}
 <div ref={chatEndRef} />
 </div>
 </div>
 {/* Bottom Pill Composer */}
 <div className="composer-wrapper">
 <div className="composer-box">
 <label className="attach-btn" title="Upload PDF">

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
 onKeyDown={(e) => e.key === "Enter" && askQuestion()}
 placeholder="Ask anything about your notes..."
 disabled={loading}
 />
 <button
 className="send-btn"
 onClick={() => askQuestion()}
 disabled={loading || !question.trim()}
 title="Send message"
 >
 ↑
 </button>
 </div>
 <div className="composer-footer">
 Answers are generated from your uploaded PDFs and notes.
 </div>
 </div>
 </main>
 </div>
 );
}
export default App;