import express from "express";
import cors from "cors";
import http from "http";
import { Server } from "socket.io";
import { GoogleGenAI } from "@google/genai";

const app = express();

app.use(cors());
app.use(express.json());

const server = http.createServer(app);

// 🔥 Socket Setup
const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

// 🔑 Gemini Setup
const ai = new GoogleGenAI({
  apiKey: "AIzaSyDxbI1h9sWjMVTY37pCkwif2gO-FwTAQw8",
});

// ✅ Free Gemini Model
const MODEL = "gemini-2.5-flash";


// ====================================
// 🧠 NORMAL CHAT API
// ====================================
app.post("/chat", async (req, res) => {
  try {

    const response = await ai.models.generateContent({
      model: MODEL,
      contents: req.body.message,
    });

    res.json({
      reply: response.text,
    });

  } catch (err) {

    console.error("CHAT API ERROR:", err);

    res.status(500).json({
      error: err.message,
    });
  }
});


// ====================================
// 🎙️ PODCAST GENERATOR API
// ====================================
app.post("/podcast", async (req, res) => {

  try {

    const { topic } = req.body;

    const prompt = `
Create a short podcast script.

Topic: ${topic}

Rules:
- Use HOST and GUEST
- Natural conversation
- Maximum 1 minute
`;

    const response = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
    });

    // ✅ FIX
    const text = response.text;

    res.json({
      success: true,
      script: text,
    });

  } catch (err) {

    console.log(err);

    res.status(500).json({
      success: false,
      error: err.message,
    });
  }
});


// ====================================
// ⚡ REALTIME SOCKET CHAT
// ====================================
io.on("connection", (socket) => {

  console.log("User connected:", socket.id);

  // 💬 Chat Messages
  socket.on("message", async (msg) => {

    try {

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: msg,
      });

      socket.emit("reply", response.text);

    } catch (err) {

      console.error("SOCKET ERROR:", err);

      socket.emit("reply", "Error: " + err.message);
    }
  });


  // 🎤 SIMPLE TTS STYLE TEXT PROCESSING
  socket.on("tts_generate", async (data) => {

    try {

      const { text, language, voice } = data;

      const enhancedPrompt = `
Convert this text into natural spoken style.

Language: ${language}

Tone: ${voice.style}

Text:
${text}
`;

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: enhancedPrompt,
      });

      socket.emit("tts_response", {
        success: true,
        text: response.text,
        message: "Text processed successfully",
      });

    } catch (err) {

      console.error("TTS ERROR:", err);

      socket.emit("tts_error", {
        message: err.message,
      });
    }
  });


  // ❌ Disconnect
  socket.on("disconnect", () => {
    console.log("User disconnected");
  });

});


// ====================================
// 🚀 START SERVER
// ====================================
const port = 3000;
const host = '0.0.0.0';

server.listen(port, host, () => {
  console.log(`✅ Server running on all interfaces at port ${port}`);
});