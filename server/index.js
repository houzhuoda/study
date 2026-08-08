import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { existsSync, mkdirSync } from "fs";

import "./db.js";
import { authMiddleware } from "./auth.js";
import { insert, genId } from "./db.js";

import authRoutes from "./routes/auth.js";
import productRoutes from "./routes/products.js";
import contentRoutes from "./routes/content.js";
import videoRoutes from "./routes/videos.js";
import publishRoutes from "./routes/publish.js";
import interactionRoutes from "./routes/interaction.js";
import trafficRoutes from "./routes/traffic.js";
import analyticsRoutes from "./routes/analytics.js";
import systemRoutes from "./routes/system.js";
import ttsRoutes from "./routes/tts.js";
import knowledgeRoutes from "./routes/knowledge.js";

dotenv.config();

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: "50mb" }));

// 上传目录静态服务
const uploadsDir = join(__dirname, "public", "uploads");
if (!existsSync(uploadsDir)) mkdirSync(uploadsDir, { recursive: true });
app.use("/uploads", express.static(uploadsDir, {
  setHeaders: (res, path) => {
    if (path.endsWith(".webm")) res.setHeader("Content-Type", "video/webm");
    if (path.endsWith(".mp4")) res.setHeader("Content-Type", "video/mp4");
    if (path.endsWith(".mp3")) res.setHeader("Content-Type", "audio/mpeg");
  },
}));

// 日志中间件
app.use((req, res, next) => {
  if (req.path.startsWith("/api/") && req.method !== "GET") {
    const log = {
      id: genId("log_"),
      user: req.headers.authorization ? "authenticated" : "anonymous",
      action: `${req.method} ${req.path}`,
      ip: req.ip,
      ctime: new Date().toISOString(),
    };
    insert("logs", log);
  }
  next();
});

// 路由
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/content", contentRoutes);
app.use("/api/videos", videoRoutes);
app.use("/api/publish", publishRoutes);
app.use("/api/interaction", interactionRoutes);
app.use("/api/traffic", trafficRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/system", systemRoutes);
app.use("/api/tts", ttsRoutes);
app.use("/api/knowledge", knowledgeRoutes);

// 健康检查
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// 静态文件
const distDir = join(__dirname, "..", "dist");
if (existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get("*", (req, res) => {
    if (!req.path.startsWith("/api/")) {
      res.sendFile(join(distDir, "index.html"));
    }
  });
}

app.listen(PORT, () => {
  console.log(`\n🚀 AI 社媒营销系统已启动: http://localhost:${PORT}`);
  console.log(`🔐 默认账号: admin / admin123\n`);
});
