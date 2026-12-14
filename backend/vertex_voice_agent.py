import os
import speech_recognition as sr
import pyttsx3
from dotenv import load_dotenv
from google import genai
from google.genai import types
from tools import search_notes

load_dotenv()

# Uses your AQ.Ab8... Vertex AI Express Mode key
gemini = genai.Client(
    vertexai=True,
    api_key=os.getenv("GEMINI_API_KEY"),
)

recognizer = sr.Recognizer()

def speak_text(text):
    engine = pyttsx3.init()
    engine.setProperty("rate", 175)
    engine.say(text)
    engine.runAndWait()

def listen_mic():
    with sr.Microphone() as source:
        print("\n🎙  Listening... Speak now!")
        recognizer.adjust_for_ambient_noise(source, duration=0.5)
        audio = recognizer.listen(source)
    try:
        return recognizer.recognize_google(audio)
    except sr.UnknownValueError:
        return ""

print("🎙  Vertex AI Study Buddy Ready! Press Ctrl+C to stop.")
while True:
    try:
        user_text = listen_mic()
        if not user_text:
            print("Didn't catch that. Try speaking again.")
            continue

        print(f"You: {user_text}")

        # Gemini automatically calls search_notes() using your AQ.Ab8 key
        response = gemini.models.generate_content(
            model="gemini-2.5-flash",
            contents=user_text,
            config=types.GenerateContentConfig(
                system_instruction=(
                    "You are Study Buddy, a friendly voice tutor. "
                    "Keep answers short, like a real conversation. "
                    "Use search_notes for anything about the student's notes and say which file you used."
                ),
                tools=[search_notes],
            ),
        )

        reply = response.text
        print(f"Study Buddy: {reply}")
        speak_text(reply)

    except KeyboardInterrupt:
        print("\nBye!")
        break
