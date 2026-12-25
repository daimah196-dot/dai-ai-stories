import express from "express";
import OpenAI from "openai";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/roleplay", async (req, res) => {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return res.status(503).json({ error: "API key belum dipasang. Tambahkan OPENAI_API_KEY di Secrets/Environment Variables hosting." });
    }
    const { message, character, persona, mode, history = [] } = req.body || {};
    if (!message || typeof message !== "string") return res.status(400).json({ error: "Pesan belum diisi." });

    const mature = mode === "mature";
    const instructions = [
      "Kamu adalah mesin penulis roleplay interaktif untuk Dai AI Stories.",
      "Tulis dalam Bahasa Indonesia yang alami, hidup, sinematik, dan konsisten dengan karakter.",
      "Gabungkan narasi novel, dialog, gestur, suasana, dan respons karakter. Jangan hanya menjawab seperti chatbot.",
      "Jangan mengambil alih keputusan, pikiran, atau dialog tokoh pengguna. Akhiri dengan ruang bagi pengguna untuk merespons.",
      "Semua karakter dalam cerita Mature adalah orang dewasa berusia minimal 18 tahun.",
      "Tidak boleh ada karakter di bawah umur dalam konteks romantis atau seksual.",
      "Mode Mature boleh menghadirkan romansa dewasa, godaan, ketegangan sensual non-grafis, konflik hubungan, dan kedekatan emosional; jangan menulis uraian seksual grafis.",
      "Jaga persetujuan, batas pribadi, dan agensi semua karakter."
    ].join(" ");
    const context = `Mode: ${mature ? "Mature 18+" : "Normal"}. Karakter: ${character || "Karakter belum dipilih"}. Persona pengguna: ${persona || "Belum diatur"}.`;
    const input = [
      ...history.slice(-12).map(m => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content || "") })),
      { role: "user", content: `${context}\n\nPesan/aksi pengguna: ${message}` }
    ];
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      instructions,
      input,
      max_output_tokens: 900
    });
    res.json({ reply: response.output_text || "Aku belum bisa menyusun balasan. Coba kirim pesan lagi." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Terjadi kendala saat membuat cerita. Periksa API key, model, dan log hosting." });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Dai AI Stories berjalan pada port ${port}`));