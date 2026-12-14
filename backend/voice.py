import os
import io
import wave
import json
import asyncio
import av
import edge_tts
from dotenv import load_dotenv
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from groq import Groq
from tools import search_notes

load_dotenv()

router = APIRouter()
groq_ai = Groq(api_key=os.getenv("GROQ_API_KEY"))

def pcm16k_to_wav(pcm_bytes: bytes) -> io.BytesIO:
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(16000)
        wf.writeframes(pcm_bytes)
    buf.name = "mic.wav"
    buf.seek(0)
    return buf

async def text_to_pcm24k(text: str) -> bytes:
    communicate = edge_tts.Communicate(text, voice="en-US-AriaNeural")
    mp3_buf = io.BytesIO()
    async for chunk in communicate.stream():
        if chunk["type"] == "audio":
            mp3_buf.write(chunk["data"])
    mp3_buf.seek(0)

    pcm_out = bytearray()
    container = av.open(mp3_buf, format="mp3")
    resampler = av.AudioResampler(format="s16", layout="mono", rate=24000)
    for frame in container.decode(audio=0):
        for resampled in resampler.resample(frame):
            pcm_out.extend(resampled.to_ndarray().tobytes())
    return bytes(pcm_out)

def ask_groq_buddy(user_text: str) -> str:
    notes = search_notes(user_text)
    response = groq_ai.chat.completions.create(
        model="openai/gpt-oss-120b",
        messages=[
            {
                "role": "system",
                "content": (
                    "You are Study Buddy, a friendly voice tutor. "
                    "Keep answers short, like a real conversation. "
                    "Use ONLY these notes and say which file you used:\n\n"
                    + notes
                ),
            },
            {"role": "user", "content": user_text},
        ],
        temperature=0.3,
    )
    return response.choices[0].message.content or "Sorry, I couldn't find an answer in your notes."
async def respond_with_voice(ws: WebSocket, user_text: str):
    print(f"You: {user_text}")
    reply = await asyncio.to_thread(ask_groq_buddy, user_text)
    print(f"Buddy: {reply}")

    await ws.send_text(json.dumps({"type": "caption", "text": reply}))
    pcm_audio = await text_to_pcm24k(reply)
    for i in range(0, len(pcm_audio), 4096):
        await ws.send_bytes(pcm_audio[i : i + 4096])
    await ws.send_text(json.dumps({"type": "done"}))

@router.websocket("/voice")
async def voice(ws: WebSocket):
    await ws.accept()
    print("🎙  Browser connected to /voice!")
    audio_buffer = bytearray()
    silence_chunks = 0

    try:
        while True:
            msg = await ws.receive()
            if msg["type"] == "websocket.disconnect":
                break

            # Mode A: Typed text fallback from browser
            if "text" in msg and msg["text"]:
                data = json.loads(msg["text"])
                if data.get("type") == "text" and data.get("text", "").strip():
                    await respond_with_voice(ws, data["text"].strip())
                continue

            # Mode B: Microphone 16kHz PCM audio from browser
            pcm = msg.get("bytes")
            if not pcm:
                continue

            samples = memoryview(pcm).cast("h")
            peak = max((abs(s) for s in samples), default=0)

            if peak > 150:
                if len(audio_buffer) == 0:
                    print(f"🗣  Hearing speech (peak={peak})...")
                audio_buffer.extend(pcm)
                silence_chunks = 0
            elif len(audio_buffer) > 0:
                audio_buffer.extend(pcm)
                silence_chunks += 1

                if silence_chunks >= 15 and len(audio_buffer) > 8000:
                    wav_file = pcm16k_to_wav(bytes(audio_buffer))
                    audio_buffer.clear()
                    silence_chunks = 0

                    user_text = await asyncio.to_thread(
                        lambda: groq_ai.audio.transcriptions.create(
                            file=wav_file,
                            model="whisper-large-v3-turbo",
                            response_format="text",
                        ).strip()
                    )
                    if user_text:
                        await respond_with_voice(ws, user_text)

    except WebSocketDisconnect:
        print("🔌 Browser disconnected from /voice")
