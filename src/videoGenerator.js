/**
 * 增强版视频生成器
 * - 高质量 Canvas 动画（渐变、粒子、转场、动态文字）
 * - 集成 Edge TTS 语音合成
 * - 音视频合流录制
 */

const PALETTES = [
  { bg1: "#0f0c29", bg2: "#302b63", bg3: "#24243e", accent: "#e94560" },
  { bg1: "#1a2a6c", bg2: "#2a4858", bg3: "#0f3460", accent: "#00d4ff" },
  { bg1: "#0d324d", bg2: "#7f00ff", bg3: "#0d324d", accent: "#fbb034" },
  { bg1: "#134e5e", bg2: "#71b280", bg3: "#134e5e", accent: "#fff200" },
  { bg1: "#1e1e2f", bg2: "#3a1078", bg3: "#1e1e2f", accent: "#ff6b6b" },
];

export async function generateVideoFromScript(scriptContent, options = {}) {
  const {
    ratio = "9:16",
    subtitleStyle = "default",
    voice = "female-zh",
    ttsUrl = null,
    onProgress = () => {},
  } = options;

  const sizes = {
    "9:16": { w: 720, h: 1280 },
    "16:9": { w: 1280, h: 720 },
    "1:1": { w: 800, h: 800 },
  };
  const { w, h } = sizes[ratio] || sizes["9:16"];

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  const subStyles = {
    default: { fill: "#ffffff", stroke: "rgba(0,0,0,0.6)", sw: 4 },
    yellow: { fill: "#ffeb3b", stroke: "rgba(0,0,0,0.7)", sw: 4 },
    brand: { fill: "#4d9fff", stroke: "rgba(255,255,255,0.5)", sw: 3 },
  };
  const ss = subStyles[subtitleStyle] || subStyles.default;

  // 构建场景
  const scenes = buildScenes(scriptContent, options.duration);

  // 准备音频
  let audioStream = null;
  let audioCtx = null;
  let audioBuffer = null;
  let audioSourceNode = null;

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

  // 计算总时长
  const totalDuration = scenes.reduce((sum, s) => sum + s.duration, 0);
  const audioDuration = audioBuffer ? audioBuffer.duration * 1000 : 0;
  const finalDuration = Math.max(totalDuration, audioDuration + 500);

  // 如果音频比画面长，延长最后一个场景
  if (audioDuration > totalDuration) {
    scenes[scenes.length - 1].duration += (audioDuration - totalDuration + 500);
  }

  // 创建流
  const canvasStream = canvas.captureStream(30);

  // 正确方式：AudioBufferSource → MediaStreamDestination
  if (audioCtx && audioBuffer) {
    const dest = audioCtx.createMediaStreamDestination();
    audioSourceNode = audioCtx.createBufferSource();
    audioSourceNode.buffer = audioBuffer;
    audioSourceNode.connect(dest);
    audioStream = dest.stream;
  }

  // 合并音视频流
  const combinedStream = new MediaStream();
  canvasStream.getVideoTracks().forEach((t) => combinedStream.addTrack(t));
  if (audioStream) {
    audioStream.getAudioTracks().forEach((t) => combinedStream.addTrack(t));
  }

  // 选择支持的编码格式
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
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      if (audioCtx) audioCtx.close();
      resolve({ blob, url });
    };
    recorder.onerror = (e) => reject(e);

    recorder.start();

    // 播放音频（使用已连接到 MediaStreamDestination 的 source node）
    if (audioSourceNode) {
      try {
        audioSourceNode.start();
      } catch (e) {
        console.warn("Audio playback failed:", e);
      }
    }

    let currentScene = 0;
    const totalScenes = scenes.length;
    let sceneStartTime = performance.now();
    let globalStartTime = performance.now();

    function renderFrame() {
      const now = performance.now();
      const globalElapsed = now - globalStartTime;

      if (globalElapsed >= finalDuration) {
        recorder.stop();
        return;
      }

      // 确定当前场景
      let elapsed = 0;
      let sceneIdx = 0;
      for (let i = 0; i < scenes.length; i++) {
        elapsed += scenes[i].duration;
        if (globalElapsed < elapsed) { sceneIdx = i; break; }
        sceneIdx = i;
      }

      if (sceneIdx !== currentScene) {
        currentScene = sceneIdx;
        sceneStartTime = now - (globalElapsed - (elapsed - scenes[sceneIdx].duration));
      }

      const sceneElapsed = now - sceneStartTime;
      const sceneProgress = Math.min(sceneElapsed / scenes[sceneIdx].duration, 1);

      // 绘制
      drawScene(ctx, w, h, scenes[sceneIdx], sceneProgress, ss, currentScene);

      // 全局进度
      onProgress(Math.min(Math.round((globalElapsed / finalDuration) * 100), 99));

      requestAnimationFrame(renderFrame);
    }

    requestAnimationFrame(renderFrame);
  });
}

function buildScenes(content, duration) {
  const scenes = [];
  const totalSec = parseInt(duration) || 30;
  const scriptScenes = content?.scenes || [];
  const sceneCount = Math.max(scriptScenes.length, 1);
  const sceneDuration = Math.max(2000, Math.min(5000, (totalSec * 1000) / (sceneCount + 2)));

  // 标题场景
  scenes.push({
    type: "title",
    duration: sceneDuration,
    title: content?.title || "营销视频",
    hook: content?.hook || "",
    palette: PALETTES[0],
  });

  // 内容场景
  scriptScenes.forEach((sc, i) => {
    scenes.push({
      type: "content",
      duration: sceneDuration,
      scene: sc,
      index: i,
      palette: PALETTES[(i + 1) % PALETTES.length],
    });
  });

  // CTA 场景
  scenes.push({
    type: "cta",
    duration: sceneDuration,
    cta: content?.cta || "",
    hashtags: content?.hashtags || [],
    palette: PALETTES[2],
  });

  return scenes;
}

function drawScene(ctx, w, h, scene, progress, ss, sceneIdx) {
  const p = scene.palette;

  if (scene.type === "title") {
    drawTitleScene(ctx, w, h, scene, progress, p);
  } else if (scene.type === "content") {
    drawContentScene(ctx, w, h, scene, progress, p, ss);
  } else if (scene.type === "cta") {
    drawCTAScene(ctx, w, h, scene, progress, p);
  }

  // 场景间转场淡入淡出
  if (progress < 0.08) {
    const alpha = 1 - (progress / 0.08);
    ctx.fillStyle = `rgba(0,0,0,${alpha})`;
    ctx.fillRect(0, 0, w, h);
  } else if (progress > 0.92) {
    const alpha = (progress - 0.92) / 0.08;
    ctx.fillStyle = `rgba(0,0,0,${alpha})`;
    ctx.fillRect(0, 0, w, h);
  }

  // 底部品牌水印
  ctx.font = `${Math.round(w * 0.018)}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.fillStyle = "rgba(255,255,255,0.2)";
  ctx.fillText("AI 社媒营销", w / 2, h - 15);

  // 进度条（底部）
  const barH = 3;
  ctx.fillStyle = "rgba(255,255,255,0.1)";
  ctx.fillRect(0, h - barH - 20, w, barH);
  ctx.fillStyle = p.accent;
  ctx.fillRect(0, h - barH - 20, w * progress, barH);
}

function drawTitleScene(ctx, w, h, scene, progress, p) {
  // 动态渐变背景
  const grad = ctx.createLinearGradient(0, 0, w, h);
  const offset = progress * 0.3;
  grad.addColorStop(0, p.bg1);
  grad.addColorStop(0.5 + offset, p.bg2);
  grad.addColorStop(1, p.bg3);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 粒子效果
  drawParticles(ctx, w, h, progress, p.accent, 30);

  // 装饰光圈
  const cx = w / 2;
  const cy = h * 0.35;
  const radius = w * 0.3 * (0.8 + Math.sin(progress * Math.PI) * 0.2);
  const radialGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  radialGrad.addColorStop(0, hexToRgba(p.accent, 0.15));
  radialGrad.addColorStop(1, hexToRgba(p.accent, 0));
  ctx.fillStyle = radialGrad;
  ctx.fillRect(0, 0, w, h);

  // 装饰线
  const lineY = h * 0.2;
  const lineProgress = Math.min(progress * 3, 1);
  ctx.strokeStyle = hexToRgba(p.accent, 0.4);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w * 0.2, lineY);
  ctx.lineTo(w * 0.2 + (w * 0.6) * lineProgress, lineY);
  ctx.stroke();

  // 标题文字（淡入 + 上移）
  const titleY = h * 0.42 + (1 - easeOut(progress)) * 50;
  const titleAlpha = easeOut(progress);
  drawAnimatedText(ctx, scene.title, w / 2, titleY, w - 80, Math.round(w * 0.06), `rgba(255,255,255,${titleAlpha})`, true);

  // 钩子文案（延迟淡入）
  if (scene.hook && progress > 0.3) {
    const hookProgress = Math.min((progress - 0.3) / 0.4, 1);
    const hookY = h * 0.58 + (1 - easeOut(hookProgress)) * 30;
    drawAnimatedText(ctx, scene.hook, w / 2, hookY, w - 100, Math.round(w * 0.032), `rgba(255,255,255,${0.7 * easeOut(hookProgress)})`);
  }

  // 底部标签
  if (progress > 0.5) {
    const tagAlpha = Math.min((progress - 0.5) / 0.3, 1);
    ctx.font = `bold ${Math.round(w * 0.022)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = hexToRgba(p.accent, tagAlpha);
    const tagW = ctx.measureText("营销短视频").width + 40;
    const tagH = Math.round(w * 0.045);
    const tagX = w / 2 - tagW / 2;
    const tagY = h * 0.72;
    ctx.beginPath();
    roundRect(ctx, tagX, tagY, tagW, tagH, tagH / 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${tagAlpha})`;
    ctx.fillText("营销短视频", w / 2, tagY + tagH / 2);
  }
}

function drawContentScene(ctx, w, h, scene, progress, p, ss) {
  // 渐变背景
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, p.bg1);
  grad.addColorStop(0.5, p.bg2);
  grad.addColorStop(1, p.bg3);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 粒子
  drawParticles(ctx, w, h, progress, p.accent, 20);

  const sc = scene.scene;

  // 场景编号标签
  if (progress < 0.9) {
    const tagAlpha = progress < 0.1 ? progress * 10 : progress > 0.8 ? (1 - progress) * 5 : 1;
    ctx.font = `bold ${Math.round(w * 0.02)}px sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = hexToRgba(p.accent, tagAlpha * 0.8);
    ctx.fillText(`场景 ${sc.scene || scene.index + 1}`, 30, 30);
  }

  // 画面描述（上方，淡入）
  if (sc.visual) {
    const vAlpha = easeOut(Math.min(progress * 2, 1));
    drawAnimatedText(ctx, `🎬 ${sc.visual}`, w / 2, h * 0.22, w - 60, Math.round(w * 0.025), `rgba(255,255,255,${0.4 * vAlpha})`);
  }

  // 旁白文字（中间大字，滑入）
  if (sc.narration) {
    const nProgress = Math.min(progress * 1.5, 1);
    const nY = h * 0.45 + (1 - easeOut(nProgress)) * 40;
    const nAlpha = easeOut(nProgress);
    drawAnimatedText(ctx, sc.narration, w / 2, nY, w - 60, Math.round(w * 0.04), `rgba(255,255,255,${nAlpha})`, true);
  }

  // 字幕条（底部，延迟出现）
  if (sc.subtitle) {
    const subProgress = Math.min(Math.max((progress - 0.15) / 0.3, 0), 1);
    if (subProgress > 0) {
      const subY = h - 120;
      const subH = 60;
      const subAlpha = easeOut(subProgress);

      // 字幕背景
      ctx.fillStyle = `rgba(0,0,0,${0.5 * subAlpha})`;
      ctx.fillRect(0, subY, w, subH);

      // 左侧色条
      ctx.fillStyle = hexToRgba(p.accent, subAlpha);
      ctx.fillRect(0, subY, 5, subH);

      // 字幕文字
      ctx.font = `bold ${Math.round(w * 0.028)}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.strokeStyle = `rgba(0,0,0,${0.6 * subAlpha})`;
      ctx.lineWidth = ss.sw;
      ctx.strokeText(sc.subtitle, w / 2, subY + subH / 2);
      ctx.fillStyle = `rgba(${hexToRgb(ss.fill)},${subAlpha})`;
      ctx.fillText(sc.subtitle, w / 2, subY + subH / 2);
    }
  }

  // 装饰元素 — 右上角几何图形
  const shapeAlpha = 0.06 + Math.sin(progress * Math.PI) * 0.03;
  ctx.fillStyle = hexToRgba(p.accent, shapeAlpha);
  ctx.beginPath();
  ctx.arc(w - 50, 60, 80, 0, Math.PI * 2);
  ctx.fill();
}

function drawCTAScene(ctx, w, h, scene, progress, p) {
  // 渐变背景
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, p.bg2);
  grad.addColorStop(1, p.bg1);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 粒子
  drawParticles(ctx, w, h, progress, p.accent, 35);

  // 脉冲光圈
  const pulseRadius = w * 0.2 * (1 + Math.sin(progress * Math.PI * 2) * 0.15);
  const pulseGrad = ctx.createRadialGradient(w / 2, h * 0.35, 0, w / 2, h * 0.35, pulseRadius);
  pulseGrad.addColorStop(0, hexToRgba(p.accent, 0.2));
  pulseGrad.addColorStop(1, hexToRgba(p.accent, 0));
  ctx.fillStyle = pulseGrad;
  ctx.fillRect(0, 0, w, h);

  // "立即行动" 标题
  const titleProgress = easeOut(Math.min(progress * 2, 1));
  const titleScale = 0.8 + titleProgress * 0.2;
  ctx.save();
  ctx.translate(w / 2, h * 0.3);
  ctx.scale(titleScale, titleScale);
  drawAnimatedText(ctx, "立即行动", 0, 0, w - 80, Math.round(w * 0.055), `rgba(255,255,255,${titleProgress})`, true);
  ctx.restore();

  // CTA 文案
  if (scene.cta && progress > 0.2) {
    const ctaProgress = Math.min((progress - 0.2) / 0.4, 1);
    drawAnimatedText(ctx, scene.cta, w / 2, h * 0.48, w - 60, Math.round(w * 0.032), `rgba(255,255,255,${easeOut(ctaProgress)})`);
  }

  // 标签
  if (scene.hashtags?.length && progress > 0.4) {
    const tagProgress = Math.min((progress - 0.4) / 0.3, 1);
    const tags = scene.hashtags.map((t) => `#${t}`).join("  ");
    drawAnimatedText(ctx, tags, w / 2, h * 0.65, w - 40, Math.round(w * 0.022), `rgba(255,255,255,${0.5 * easeOut(tagProgress)})`);
  }

  // 按钮样式
  if (progress > 0.5) {
    const btnProgress = Math.min((progress - 0.5) / 0.3, 1);
    const btnW = w * 0.4;
    const btnH = h * 0.06;
    const btnX = w / 2 - btnW / 2;
    const btnY = h * 0.75;
    const btnAlpha = easeOut(btnProgress);

    ctx.fillStyle = hexToRgba(p.accent, btnAlpha);
    ctx.beginPath();
    roundRect(ctx, btnX, btnY, btnW, btnH, btnH / 2);
    ctx.fill();

    ctx.font = `bold ${Math.round(w * 0.025)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = `rgba(255,255,255,${btnAlpha})`;
    ctx.fillText("点击关注", w / 2, btnY + btnH / 2);
  }
}

// 粒子系统
function drawParticles(ctx, w, h, progress, color, count) {
  const time = progress * Math.PI * 2;
  for (let i = 0; i < count; i++) {
    const seed = i * 137.5;
    const x = (Math.sin(seed) * 0.5 + 0.5) * w + Math.sin(time + seed) * 30;
    const y = (Math.cos(seed * 1.3) * 0.5 + 0.5) * h + Math.cos(time + seed * 0.7) * 20;
    const size = 1 + Math.sin(time + seed) * 1.5 + 1;
    const alpha = 0.1 + Math.sin(time + seed * 2) * 0.05;
    ctx.fillStyle = hexToRgba(color, Math.max(alpha, 0));
    ctx.beginPath();
    ctx.arc(x, y, Math.max(size, 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
}

// 动画文字（带淡入）
function drawAnimatedText(ctx, text, cx, cy, maxWidth, size, color, bold = false) {
  ctx.font = `${bold ? "bold " : ""}${size}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;

  const lines = wrapText(ctx, text, maxWidth);
  const lineHeight = size * 1.4;
  const startY = cy - ((lines.length - 1) * lineHeight) / 2;

  lines.forEach((line, i) => {
    ctx.fillText(line, cx, startY + i * lineHeight);
  });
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

function easeOut(t) {
  return 1 - Math.pow(1 - t, 3);
}

function hexToRgba(hex, alpha) {
  const rgb = hexToRgb(hex);
  return `rgba(${rgb},${alpha})`;
}

function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `${r},${g},${b}`;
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
