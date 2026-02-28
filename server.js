import express from "express";
import fetch from "node-fetch";
import cors from "cors";
import { YoutubeTranscript } from "youtube-transcript";
import PDFDocument from "pdfkit";
import { v4 as uuidv4 } from "uuid";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

/* ================== YOUTUBE TRANSCRIPT ================== */
app.post("/api/youtube-transcript", async (req, res) => {
  try {
    const { url } = req.body;
    const transcript = await YoutubeTranscript.fetchTranscript(url);
    const text = transcript.map(t => t.text).join(" ");
    res.json({ transcript: text });
  } catch {
    res.status(400).json({ error: "Transcript not available" });
  }
});

/* ================== AI GENERATION ================== */
app.post("/api/generate", async (req, res) => {
  try {
    const { prompt } = req.body;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3
      })
    });

    const data = await response.json();
    res.json({ text: data.choices[0].message.content });
  } catch {
    res.status(500).json({ error: "AI generation failed" });
  }
});

/* ================== PDF EXPORT ================== */
app.post("/api/pdf", async (req, res) => {
  const { title, content } = req.body;

  const doc = new PDFDocument({ margin: 40 });
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename=notes-${uuidv4()}.pdf`
  );

  doc.pipe(res);
  doc.fontSize(18).text(title, { align: "center" });
  doc.moveDown();
  doc.fontSize(11).text(content, { lineGap: 4 });
  doc.end();
});

app.listen(3000, () =>
  console.log("✅ Backend running at http://localhost:3000")
);