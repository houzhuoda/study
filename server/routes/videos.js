import { Router } from "express";
import { readTable, insert, update, remove, findById, genId } from "../db.js";
import { authMiddleware, requireRole } from "../auth.js";
import { callLLM, parseJSON } from "../llm.js";
import { join, dirname, extname } from "path";
import { fileURLToPath } from "url";
import { writeFileSync, existsSync, mkdirSync } from "fs";
import dotenv from "dotenv";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import multer from "multer";

dotenv.config();

const __dirname = dirname(fileURLToPath(import.meta.url));
const uploadsDir = join(__dirname, "..", "public", "uploads");
if (!existsSync(uploadsDir)) mkdirSync(uploadsDir, { recursive: true });

const ZHIPU_API_KEY = process.env.OPENAI_API_KEY;
const ZHIPU_BASE_URL = process.env.OPENAI_BASE_URL || "https://open.bigmodel.cn/api/paas/v4";

const router = Router();
router.use(authMiddleware);

// 视频直接上传配置
const videoUploadDir = join(uploadsDir, "videos");
if (!existsSync(videoUploadDir)) mkdirSync(videoUploadDir, { recursive: true });

const videoStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, videoUploadDir),
  filename: (req, file, cb) => {
    let origName = file.originalname;
    try { origName = Buffer.from(file.originalname, "latin1").toString("utf8"); } catch {}
    cb(null, `manual_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${extname(origName)}`);
  },
});

const videoUpload = multer({
  storage: videoStorage,
  limits: { fileSize: 500 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = extname(file.originalname).toLowerCase();
    if (ext.match(/\.(mp4|webm|mov|avi|mkv|m4v)$/)) cb(null, true);
    else cb(new Error("仅支持视频文件"));
  },
});

router.get("/", (req, res) => {
  const { status, scriptId, page = 1, pageSize = 20 } = req.query;
  let videos = readTable("videos");
  if (status) videos = videos.filter((v) => v.status === status);
  if (scriptId) videos = videos.filter((v) => v.scriptId === scriptId);
  videos.sort((a, b) => new Date(b.ctime) - new Date(a.ctime));
  const total = videos.length;
  const start = (page - 1) * pageSize;
  res.json({
    success: true,
    total,
    page: Number(page),
    pageSize: Number(pageSize),
    videos: videos.slice(start, start + Number(pageSize)),
  });
});

router.get("/:id", (req, res) => {
  const video = findById("videos", req.params.id);
  if (!video) return res.status(404).json({ success: false, message: "视频不存在" });
  res.json({ success: true, video });
});

// 构建视频生成 prompt
function buildVideoPrompt(scriptContent, form) {
  const parts = [];
  const title = scriptContent?.title || "";
  const hook = scriptContent?.hook || "";
  const scenes = scriptContent?.scenes || [];
  const cta = scriptContent?.cta || "";

  // 构建详细画面描述
  parts.push(`这是一个营销短视频，标题：${title}。`);
  if (hook) parts.push(`开场：${hook}。`);
  
  scenes.forEach((sc, i) => {
    const visual = sc.visual || "";
    const narration = sc.narration || "";
    const subtitle = sc.subtitle || "";
    parts.push(`场景${i + 1}：${visual}。${narration ? "旁白：" + narration : ""}。${subtitle ? "字幕：" + subtitle : ""}。`);
  });

  if (cta) parts.push(`结尾行动号召：${cta}。`);

  // 添加风格指导
  parts.push("画面要求：人物形象自然真实，场景生动，光线柔和，镜头运动流畅，有故事感和情感表达。");
  
  return parts.join("");
}

// 提交 CogVideoX 生成任务
async function submitCogVideoTask(prompt, size, duration) {
  const body = {
    model: "cogvideox-2",
    prompt: prompt.substring(0, 512),
    quality: "quality",
    with_audio: false,
    size: size,
    fps: 30,
    duration: 10,
  };

  const resp = await fetch(`${ZHIPU_BASE_URL}/videos/generations`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${ZHIPU_API_KEY}`,
    },
    body: JSON.stringify(body),
  });

  const data = await resp.json();
  if (!resp.ok) throw new Error(`CogVideoX 提交失败: ${data.error?.message || resp.statusText}`);
  return data;
}

// 查询异步结果
async function pollCogVideoResult(taskId) {
  const resp = await fetch(`${ZHIPU_BASE_URL}/async-result/${taskId}`, {
    headers: { Authorization: `Bearer ${ZHIPU_API_KEY}` },
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(`查询失败: ${data.error?.message || resp.statusText}`);
  return data;
}

// 下载远程视频到本地
async function downloadVideo(url, filePath) {
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`下载失败: ${resp.statusText}`);
  const arrayBuffer = await resp.arrayBuffer();
  writeFileSync(filePath, Buffer.from(arrayBuffer));
}

router.post("/", async (req, res) => {
  const { scriptId, mode, ratio, duration, voice, subtitleStyle, materialIds, materialUrls } = req.body;
  const script = findById("scripts", scriptId);
  if (!script) return res.status(404).json({ success: false, message: "脚本不存在" });

  // 尺寸映射
  const sizeMap = {
    "9:16": "1080x1920",
    "16:9": "1920x1080",
    "1:1": "1024x1024",
  };
  const size = sizeMap[ratio] || "1080x1920";
  const dur = parseInt(duration) || 5;

  // 构建 prompt
  const prompt = buildVideoPrompt(script.content, req.body);

  const video = {
    id: genId("video_"),
    scriptId,
    productName: script.productName,
    mode: mode || "graphic",
    ratio: ratio || "9:16",
    duration: duration || "5",
    voice: voice || "female-zh",
    subtitleStyle: subtitleStyle || "default",
    materialIds: materialIds || [],
    materialUrls: materialUrls || [],
    url: "",
    thumbnail: "",
    status: "generating",
    progress: 0,
    taskId: "",
    createdBy: req.user.username,
    ctime: new Date().toISOString(),
  };
  insert("videos", video);

  // 构建 TTS 旁白文本
  const narrationText = buildNarrationText(script.content);

  // 异步提交 CogVideoX 任务 + TTS 配音
  try {
    update("videos", video.id, { progress: 3 });

    // 并行：提交 CogVideoX + 生成 TTS
    const tasks = [];

    // 1. 提交 CogVideoX
    tasks.push(submitCogVideoTask(prompt, size, dur).then(taskResp => {
      update("videos", video.id, { taskId: taskResp.id, progress: 8 });
      return { type: "cogvideo", taskId: taskResp.id };
    }));

    // 2. 生成 TTS
    if (narrationText) {
      tasks.push(generateTTS(narrationText, voice || "female-zh", video.id).then(ttsUrl => {
        update("videos", video.id, { ttsUrl, progress: 8 });
        return { type: "tts", url: ttsUrl };
      }).catch(err => {
        console.error("TTS failed:", err.message);
        return { type: "tts", url: null };
      }));
    }

    const results = await Promise.all(tasks);
    const cogvideoResult = results.find(r => r.type === "cogvideo");
    const ttsResult = results.find(r => r.type === "tts");

    if (cogvideoResult?.taskId) {
      pollAndSave(video.id, cogvideoResult.taskId, size, ratio, ttsResult?.url);
    } else {
      update("videos", video.id, { status: "failed", progress: 0 });
    }
  } catch (err) {
    console.error("Video generation error:", err);
    update("videos", video.id, { status: "failed", progress: 0 });
  }

  res.json({ success: true, video });
});

// 生成 TTS 配音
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

async function generateTTS(text, voice, id) {
  const voiceName = voiceMap[voice] || voiceMap["female-zh"];
  const fileName = `tts_${id}.mp3`;
  const filePath = join(uploadsDir, fileName);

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
  return `/uploads/${fileName}`;
}

// 构建旁白文本
function buildNarrationText(content) {
  const parts = [];
  if (content?.hook) parts.push(content.hook);
  if (content?.scenes?.length) {
    content.scenes.forEach((sc) => {
      if (sc.narration) parts.push(sc.narration);
      else if (sc.subtitle) parts.push(sc.subtitle);
    });
  }
  if (content?.cta) parts.push(content.cta);
  return parts.join("。");
}

// 异步轮询并保存视频
async function pollAndSave(videoId, taskId, size, ratio, ttsUrl) {
  const maxAttempts = 120;
  let lastProgress = 10;

  for (let i = 0; i < maxAttempts; i++) {
    await new Promise((r) => setTimeout(r, 5000));

    try {
      const result = await pollCogVideoResult(taskId);

      if (result.task_status === "SUCCESS") {
        const videoResult = result.video_result?.[0];
        if (videoResult?.url) {
          const fileName = `clip_${videoId}.mp4`;
          const filePath = join(uploadsDir, fileName);

          let finalUrl;
          try {
            await downloadVideo(videoResult.url, filePath);
            finalUrl = `/uploads/${fileName}`;
          } catch {
            finalUrl = videoResult.url;
          }

          update("videos", videoId, {
            status: "clip_ready",
            progress: 100,
            clipUrl: finalUrl,
            thumbnail: videoResult.cover_image_url || "",
            ttsUrl: ttsUrl || "",
          });
        } else {
          update("videos", videoId, { status: "failed", progress: 0 });
        }
        return;
      }

      if (result.task_status === "FAIL") {
        update("videos", videoId, { status: "failed", progress: 0 });
        return;
      }

      const progress = Math.min(10 + Math.round((i / maxAttempts) * 85), 95);
      if (progress > lastProgress) {
        lastProgress = progress;
        update("videos", videoId, { progress });
      }
    } catch (err) {
      console.error(`Poll error for ${videoId}:`, err.message);
    }
  }

  const v = findById("videos", videoId);
  if (v && v.status === "generating") {
    update("videos", videoId, { status: "failed", progress: 0 });
  }
}

// 前端生成视频后上传文件（保留兼容）
router.post("/:id/upload", (req, res) => {
  const { videoData } = req.body;
  if (!videoData) return res.status(400).json({ success: false, message: "缺少视频数据" });

  const video = findById("videos", req.params.id);
  if (!video) return res.status(404).json({ success: false, message: "视频不存在" });

  try {
    const base64Data = videoData.replace(/^data:video\/(webm|mp4|octet-stream);base64,/, "");
    const fileName = `video_${req.params.id}.mp4`;
    writeFileSync(join(uploadsDir, fileName), Buffer.from(base64Data, "base64"));

    update("videos", req.params.id, {
      status: "completed",
      progress: 100,
      url: `/uploads/${fileName}`,
    });
    res.json({ success: true, url: `/uploads/${fileName}` });
  } catch (err) {
    res.status(500).json({ success: false, message: "上传失败: " + err.message });
  }
});

// 自主上传视频文件
router.post("/upload", videoUpload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: "请选择视频文件" });

  let origName = req.file.originalname;
  try { origName = Buffer.from(req.file.originalname, "latin1").toString("utf8"); } catch {}

  const { productId, productName, ratio, duration, mode } = req.body;
  const video = {
    id: genId("video_"),
    scriptId: "",
    productId: productId || "",
    productName: productName || "自主上传",
    mode: mode || "manual",
    ratio: ratio || "16:9",
    duration: duration || "",
    voice: "",
    subtitleStyle: "",
    materialIds: [],
    materialUrls: [],
    url: `/uploads/videos/${req.file.filename}`,
    thumbnail: "",
    status: "completed",
    progress: 100,
    taskId: "",
    source: "manual",
    fileSize: req.file.size,
    fileName: origName,
    createdBy: req.user.username,
    ctime: new Date().toISOString(),
  };
  insert("videos", video);
  res.json({ success: true, video });
});

router.delete("/:id", (req, res) => {
  const ok = remove("videos", req.params.id);
  if (!ok) return res.status(404).json({ success: false, message: "视频不存在" });
  res.json({ success: true });
});

router.post("/:id/regenerate", (req, res) => {
  const video = findById("videos", req.params.id);
  if (!video) return res.status(404).json({ success: false, message: "视频不存在" });
  
  const script = findById("scripts", video.scriptId);
  if (!script) return res.status(404).json({ success: false, message: "脚本不存在" });

  const sizeMap = { "9:16": "1080x1920", "16:9": "1920x1080", "1:1": "1024x1024" };
  const size = sizeMap[video.ratio] || "1080x1920";
  const prompt = buildVideoPrompt(script.content, video);
  const narrationText = buildNarrationText(script.content);

  update("videos", req.params.id, { status: "generating", progress: 0, url: "", clipUrl: "", thumbnail: "", ttsUrl: "" });

  (async () => {
    try {
      update("videos", req.params.id, { progress: 3 });
      const tasks = [];
      
      tasks.push(submitCogVideoTask(prompt, size, parseInt(video.duration) || 5).then(taskResp => {
        update("videos", req.params.id, { taskId: taskResp.id, progress: 8 });
        return { type: "cogvideo", taskId: taskResp.id };
      }));

      if (narrationText) {
        tasks.push(generateTTS(narrationText, video.voice || "female-zh", req.params.id).then(ttsUrl => {
          update("videos", req.params.id, { ttsUrl, progress: 8 });
          return { type: "tts", url: ttsUrl };
        }).catch(err => {
          console.error("TTS failed:", err.message);
          return { type: "tts", url: null };
        }));
      }

      const results = await Promise.all(tasks);
      const cogvideoResult = results.find(r => r.type === "cogvideo");
      const ttsResult = results.find(r => r.type === "tts");

      if (cogvideoResult?.taskId) {
        pollAndSave(req.params.id, cogvideoResult.taskId, size, video.ratio, ttsResult?.url);
      } else {
        update("videos", req.params.id, { status: "failed", progress: 0 });
      }
    } catch (err) {
      update("videos", req.params.id, { status: "failed", progress: 0 });
    }
  })();

  res.json({ success: true });
});

export default router;
