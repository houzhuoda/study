import { Router } from "express";
import { authMiddleware } from "../auth.js";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { writeFileSync, existsSync, mkdirSync } from "fs";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

const __dirname = dirname(fileURLToPath(import.meta.url));
const uploadsDir = join(__dirname, "..", "public", "uploads");
if (!existsSync(uploadsDir)) mkdirSync(uploadsDir, { recursive: true });

const router = Router();
router.use(authMiddleware);

const voiceMap = {
  "female-zh": "zh-CN-XiaoxiaoNeural",
  "male-zh": "zh-CN-YunxiNeural",
  "female-en": "en-US-JennyNeural",
  "male-en": "en-US-GuyNeural",
  "female-zh-warm": "zh-CN-XiaoyiNeural",
  "male-zh-mature": "zh-CN-YunjianNeural",
  "female-zh-child": "zh-CN-XiaohanNeural",
  "male-zh-young": "zh-CN-YunyangNeural",
  "female-zh-news": "zh-CN-XiaomengNeural",
  "male-zh-news": "zh-CN-YunfengNeural",
  "female-zh-sweet": "zh-CN-XiaomoNeural",
  "male-zh-calm": "zh-CN-YunhaoNeural",
  "female-zh-lively": "zh-CN-XiaoruiNeural",
  "male-zh-powerful": "zh-CN-YunzeNeural",
  "female-en-warm": "en-US-AvaNeural",
  "male-en-warm": "en-US-DavisNeural",
  "female-en-cheerful": "en-US-AmberNeural",
  "male-en-calm": "en-US-JasonNeural",
  "female-en-professional": "en-US-AshleyNeural",
  "male-en-professional": "en-US-TonyNeural",
  "female-ja": "ja-JP-NanamiNeural",
  "male-ja": "ja-JP-KeitaNeural",
  "female-ko": "ko-KR-SunHiNeural",
  "male-ko": "ko-KR-InJoonNeural",
};

router.post("/generate", async (req, res) => {
  const { text, voice = "female-zh", id } = req.body;
  if (!text) return res.status(400).json({ success: false, message: "缺少文本" });

  const voiceName = voiceMap[voice] || voiceMap["female-zh"];
  const fileName = `tts_${id || Date.now()}.mp3`;
  const filePath = join(uploadsDir, fileName);

  try {
    const tts = new MsEdgeTTS();
    await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);

    const { audioStream } = tts.toStream(text);
    const chunks = [];

    await new Promise((resolve, reject) => {
      audioStream.on("data", (chunk) => chunks.push(chunk));
      audioStream.on("end", resolve);
      audioStream.on("error", reject);
    });

    const buffer = Buffer.concat(chunks);
    writeFileSync(filePath, buffer);

    res.json({ success: true, url: `/uploads/${fileName}` });
  } catch (err) {
    res.status(500).json({ success: false, message: "TTS 生成失败: " + err.message });
  }
});

export default router;
