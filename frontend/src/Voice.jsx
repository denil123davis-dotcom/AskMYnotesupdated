import { useState, useRef } from "react";

export default function Voice() {
  const [active, setActive] = useState(false);
  const [hasMic, setHasMic] = useState(true);
  const [caption, setCaption] = useState("");
  const [textInput, setTextInput] = useState("");

  const wsRef = useRef(null);
  const audioCtxRef = useRef(null);
  const streamRef = useRef(null);
  const nextPlayTimeRef = useRef(0);

  function playPcm24k(arrayBuffer) {
    const ctx = audioCtxRef.current;
    if (!ctx) return;

    const int16 = new Int16Array(arrayBuffer);
    const float32 = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i++) {
      float32[i] = int16[i] / 32768;
    }

    const buffer = ctx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    const startTime = Math.max(now, nextPlayTimeRef.current);
    source.start(startTime);
    nextPlayTimeRef.current = startTime + buffer.duration;
  }

  async function startVoice() {
    const ws = new WebSocket("ws://localhost:8000/voice");
    ws.binaryType = "arraybuffer";
    wsRef.current = ws;

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const outCtx = new AudioCtx({ sampleRate: 24000 });
    audioCtxRef.current = outCtx;
    nextPlayTimeRef.current = 0;

    ws.onopen = async () => {
      setActive(true);
      setCaption("Connected! Speak or type below...");

      // Try capturing microphone; if no mic exists on PC, keep session open for text->speech
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        setHasMic(true);

        const inCtx = new AudioCtx({ sampleRate: 16000 });
        const source = inCtx.createMediaStreamSource(stream);
        const processor = inCtx.createScriptProcessor(2048, 1, 1);

        processor.onaudioprocess = (e) => {
          if (ws.readyState !== WebSocket.OPEN) return;
          const input = e.inputBuffer.getChannelData(0);
          const pcm16 = new Int16Array(input.length);
          for (let i = 0; i < input.length; i++) {
            const s = Math.max(-1, Math.min(1, input[i]));
            pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
          }
          ws.send(pcm16.buffer);
        };

        source.connect(processor);
        processor.connect(inCtx.destination);
      } catch {
        setHasMic(false);
        setCaption("No mic detected — type below and Buddy will talk back!");
      }
    };

    ws.onmessage = (event) => {
      if (typeof event.data === "string") {
        const msg = JSON.parse(event.data);
        if (msg.type === "caption") setCaption(msg.text);
      } else {
        playPcm24k(event.data);
      }
    };

    ws.onclose = () => stopVoice();
  }

  function stopVoice() {
    setActive(false);
    setCaption("");
    streamRef.current?.getTracks().forEach((t) => t.stop());
    wsRef.current?.close();
    audioCtxRef.current?.close();
  }

  function sendTypedPrompt(e) {
    e.preventDefault();
    if (!textInput.trim() || wsRef.current?.readyState !== WebSocket.OPEN) return;
    setCaption("Thinking...");
    wsRef.current.send(JSON.stringify({ type: "text", text: textInput.trim() }));
    setTextInput("");
  }

  return (
    <div style={{ display: "inline-flex", flexDirection: "column", gap: "6px" }}>
      <label className="mode" style={{ cursor: "pointer" }}>
        <input
          type="checkbox"
          checked={active}
          onChange={(e) => (e.target.checked ? startVoice() : stopVoice())}
        />
        {active ? (hasMic ? "🎙 Listening..." : "🔊 Voice Reply ON") : "🎙 Talk to Buddy"}
      </label>

      {active && (
        <form onSubmit={sendTypedPrompt} style={{ display: "flex", gap: "4px" }}>
          <input
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder={hasMic ? "Or type to Buddy..." : "Type to hear Buddy..."}
            style={{ padding: "4px 8px", fontSize: "0.85rem" }}
          />
          <button type="submit" style={{ padding: "4px 8px", fontSize: "0.85rem" }}>
            Speak
          </button>
        </form>
      )}

      {caption && (
        <small style={{ maxWidth: "280px", color: "inherit" }}>💬 {caption}</small>
      )}
    </div>
  );
}