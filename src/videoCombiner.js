/**
 * 视频合成器
 * 将 AI 生成的视频片段（CogVideoX）+ TTS 配音 + 动态字幕合成为最终长视频
 * 支持任意时长（30-90秒），AI 片段循环播放填充
 * 输出 MP4 格式（通过 ffmpeg.wasm 转码）
 */

import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile } from "@ffmpeg/util";

let ffmpegInstance = null;

async function getFFmpeg() {
  if (ffmpegInstance) return ffmpegInstance;
  ffmpegInstance = new FFmpeg();
  await ffmpegInstance.load();
  return ffmpegInstance;
}

export async function combineVideo({
  clipUrl,
  ttsUrl,
  scriptContent,
  duration,
  ratio,
  subtitleStyle,
  onProgress,
}) {
  const totalDuration = (parseInt(duration) || 30) * 1000;

  // 尺寸
  const sizes = {
    "9:16": { w: 720, h: 1280 },
    "16:9": { w: 1280, h: 720 },
    "1:1": { w: 800, h: 800 },
  };
  const { w, h } = sizes[ratio] || sizes["9:16"];

  // 加载 AI 视频片段
  const clipVideo = document.createElement("video");
  clipVideo.src = clipUrl;
  clipVideo.muted = true;
  clipVideo.loop = true;
  clipVideo.playsInline = true;
  await new Promise((resolve, reject) => {
    clipVideo.onloadeddata = resolve;
    clipVideo.onerror = reject;
  });
  await clipVideo.play();

  // 加载 TTS 音频
  let audioCtx = null;
  let audioBuffer = null;
  let audioSourceNode = null;
  let audioStream = null;

  if (ttsUrl) {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const resp = await fetch(ttsUrl);
      const arrayBuffer = await resp.arrayBuffer();
      audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    } catch (e) {
      console.warn("TTS audio load failed:", e);
    }
  }

  // 计算实际时长（取 max(设定时长, TTS 时长)）
  const audioDuration = audioBuffer ? audioBuffer.duration * 1000 : 0;
  const finalDuration = Math.max(totalDuration, audioDuration + 1000);

  // 构建字幕时间轴
  const subtitleTimeline = buildSubtitleTimeline(scriptContent, finalDuration);

  // 创建 Canvas
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  // 创建音频流
  if (audioCtx && audioBuffer) {
    const dest = audioCtx.createMediaStreamDestination();
    audioSourceNode = audioCtx.createBufferSource();
    audioSourceNode.buffer = audioBuffer;
    audioSourceNode.connect(dest);
    audioStream = dest.stream;
  }

  // 合并流
  const canvasStream = canvas.captureStream(30);
  const combinedStream = new MediaStream();
  canvasStream.getVideoTracks().forEach((t) => combinedStream.addTrack(t));
  if (audioStream) {
    audioStream.getAudioTracks().forEach((t) => combinedStream.addTrack(t));
  }

  // 选择编码格式
  const mimeTypes = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm;codecs=vp9",
    "video/webm",
  ];
  let mimeType = "video/webm";
  for (const mt of mimeTypes) {
    if (MediaRecorder.isTypeSupported(mt)) { mimeType = mt; break; }
  }

  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: 3000000,
    audioBitsPerSecond: 128000,
  });
  const chunks = [];

  return new Promise((resolve, reject) => {
    recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
    recorder.onstop = async () => {
      const webmBlob = new Blob(chunks, { type: "video/webm" });
      if (audioCtx) audioCtx.close();
      clipVideo.pause();

      try {
        // 使用 ffmpeg.wasm 将 webm 转为 mp4
        const ff = await getFFmpeg();
        await ff.writeFile("input.webm", await fetchFile(webmBlob));
        await ff.exec(["-i", "input.webm", "-c:v", "libx264", "-preset", "fast", "-crf", "23", "-c:a", "aac", "-b:a", "128k", "output.mp4"]);
        const mp4Data = await ff.readFile("output.mp4");
        const mp4Blob = new Blob([mp4Data.buffer], { type: "video/mp4" });
        const url = URL.createObjectURL(mp4Blob);
        await ff.deleteFile("input.webm");
        await ff.deleteFile("output.mp4");
        resolve({ blob: mp4Blob, url });
      } catch (err) {
        console.warn("ffmpeg conversion failed, falling back to webm:", err);
        const url = URL.createObjectURL(webmBlob);
        resolve({ blob: webmBlob, url });
      }
    };
    recorder.onerror = (e) => reject(e);

    recorder.start();

    // 播放音频
    if (audioSourceNode) {
      try { audioSourceNode.start(); } catch (e) { console.warn("Audio start failed:", e); }
    }

    const startTime = performance.now();

    function renderFrame() {
      const elapsed = performance.now() - startTime;

      if (elapsed >= finalDuration) {
        recorder.stop();
        return;
      }

      const progress = Math.min(elapsed / finalDuration, 1);

      // 绘制 AI 视频帧（cover 模式）
      drawVideoFrame(ctx, w, h, clipVideo);

      // 绘制字幕
      const currentSub = getCurrentSubtitle(subtitleTimeline, elapsed);
      if (currentSub) {
        drawSubtitle(ctx, w, h, currentSub, subtitleStyle);
      }

      // 绘制进度条
      drawProgressBar(ctx, w, h, progress);

      // 品牌水印
      ctx.font = `${Math.round(w * 0.018)}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillStyle = "rgba(255,255,255,0.3)";
      ctx.fillText("AI 社媒营销", w / 2, h - 8);

      onProgress(Math.round(progress * 100));
      requestAnimationFrame(renderFrame);
    }

    requestAnimationFrame(renderFrame);
  });
}

// 绘制视频帧（cover 模式，保持比例填充）
function drawVideoFrame(ctx, w, h, video) {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    return;
  }

  const scale = Math.max(w / vw, h / vh);
  const dw = vw * scale;
  const dh = vh * scale;
  const dx = (w - dw) / 2;
  const dy = (h - dh) / 2;

  ctx.drawImage(video, dx, dy, dw, dh);
}

// 构建字幕时间轴
function buildSubtitleTimeline(content, totalDuration) {
  const timeline = [];
  const scenes = content?.scenes || [];
  const sceneCount = Math.max(scenes.length, 1);
  const sceneDuration = totalDuration / sceneCount;

  // 标题/hook 在前 15% 时间
  if (content?.hook) {
    timeline.push({
      text: content.hook,
      start: 0,
      end: totalDuration * 0.15,
      isTitle: true,
    });
  }

  // 各场景字幕
  scenes.forEach((sc, i) => {
    const start = totalDuration * 0.15 + i * sceneDuration * 0.85;
    const end = start + sceneDuration * 0.85;
    timeline.push({
      text: sc.subtitle || sc.narration || "",
      start,
      end,
      isTitle: false,
    });
  });

  // CTA 在最后 10%
  if (content?.cta) {
    timeline.push({
      text: content.cta,
      start: totalDuration * 0.9,
      end: totalDuration,
      isTitle: true,
    });
  }

  return timeline;
}

// 获取当前字幕
function getCurrentSubtitle(timeline, elapsed) {
  return timeline.find((s) => elapsed >= s.start && elapsed < s.end && s.text);
}

// 绘制字幕
function drawSubtitle(ctx, w, h, sub, style) {
  const text = sub.text;
  if (!text) return;

  const fontSize = sub.isTitle ? Math.round(w * 0.045) : Math.round(w * 0.035);
  ctx.font = `bold ${fontSize}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // 自动换行
  const maxWidth = w * 0.85;
  const lines = wrapText(ctx, text, maxWidth);
  const lineHeight = fontSize * 1.4;
  const totalHeight = lines.length * lineHeight;

  // 字幕位置：底部 1/4 处
  const baseY = h * 0.82;
  const startY = baseY - totalHeight / 2;

  // 半透明背景条
  const padX = 20;
  const padY = 12;
  const longestLine = Math.max(...lines.map(l => ctx.measureText(l).width));
  const bgW = Math.min(longestLine + padX * 2, w - 40);
  const bgH = totalHeight + padY * 2;
  const bgX = (w - bgW) / 2;
  const bgY = startY - padY;

  ctx.fillStyle = "rgba(0,0,0,0.55)";
  roundRect(ctx, bgX, bgY, bgW, bgH, 8);
  ctx.fill();

  // 字幕文字
  const colors = {
    default: "#ffffff",
    yellow: "#ffeb3b",
    brand: "#4d9fff",
  };
  const textColor = colors[style] || colors.default;

  lines.forEach((line, i) => {
    // 描边
    ctx.strokeStyle = "rgba(0,0,0,0.7)";
    ctx.lineWidth = 3;
    ctx.strokeText(line, w / 2, startY + i * lineHeight);
    // 填充
    ctx.fillStyle = textColor;
    ctx.fillText(line, w / 2, startY + i * lineHeight);
  });
}

// 进度条
function drawProgressBar(ctx, w, h, progress) {
  const barH = 4;
  const barY = h - barH - 2;
  ctx.fillStyle = "rgba(255,255,255,0.15)";
  ctx.fillRect(0, barY, w, barH);
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.fillRect(0, barY, w * progress, barH);
}

function wrapText(ctx, text, maxWidth) {
  const chars = text.split("");
  const lines = [];
  let currentLine = "";
  for (const char of chars) {
    const testLine = currentLine + char;
    if (ctx.measureText(testLine).width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = char;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
