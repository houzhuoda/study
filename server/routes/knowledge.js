import { Router } from "express";
import { readTable, insert, update, remove, findById, genId } from "../db.js";
import { authMiddleware } from "../auth.js";
import { callLLM, parseJSON } from "../llm.js";
import multer from "multer";
import { join, dirname, extname } from "path";
import { fileURLToPath } from "url";
import { existsSync, mkdirSync, readFileSync } from "fs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const uploadsDir = join(__dirname, "..", "public", "uploads", "knowledge");
if (!existsSync(uploadsDir)) mkdirSync(uploadsDir, { recursive: true });

const router = Router();
router.use(authMiddleware);

// multer 配置
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const productId = req.params.productId || "general";
    const dir = join(uploadsDir, productId);
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = extname(file.originalname);
    cb(null, `${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [
      "text/plain", "text/markdown", "application/pdf",
      "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-powerpoint", "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "image/jpeg", "image/png", "image/gif", "image/webp", "image/bmp",
      "video/mp4", "video/webm", "video/quicktime",
      "audio/mpeg", "audio/wav", "audio/ogg",
      "application/json", "text/csv",
    ];
    if (allowed.includes(file.mimetype) || file.mimetype.startsWith("image/") || file.mimetype.startsWith("video/") || file.mimetype.startsWith("audio/")) {
      cb(null, true);
    } else {
      cb(new Error(`不支持的文件类型: ${file.mimetype}`), false);
    }
  },
});

// 文件类型分类
function categorizeFile(mimetype, originalname) {
  if (mimetype.startsWith("image/")) return "image";
  if (mimetype.startsWith("video/")) return "video";
  if (mimetype.startsWith("audio/")) return "audio";
  if (mimetype.includes("pdf") || originalname.endsWith(".pdf")) return "pdf";
  if (mimetype.includes("word") || originalname.endsWith(".doc") || originalname.endsWith(".docx")) return "document";
  if (mimetype.includes("excel") || mimetype.includes("spreadsheet") || originalname.endsWith(".xls") || originalname.endsWith(".xlsx") || originalname.endsWith(".csv")) return "spreadsheet";
  if (mimetype.includes("powerpoint") || originalname.endsWith(".ppt") || originalname.endsWith(".pptx")) return "presentation";
  return "text";
}

// 提取文本内容（简单版，支持 txt/md/json/csv）
function extractTextContent(filePath, mimetype, originalname) {
  const ext = extname(originalname).toLowerCase();
  if (ext === ".txt" || ext === ".md" || ext === ".json" || ext === ".csv" || mimetype === "text/plain" || mimetype === "text/markdown" || mimetype === "application/json" || mimetype === "text/csv") {
    try {
      return readFileSync(filePath, "utf-8").substring(0, 5000);
    } catch {
      return "";
    }
  }
  return "";
}

// ===== 知识库条目 CRUD =====

// 获取产品的所有知识库条目
router.get("/:productId", (req, res) => {
  const items = readTable("knowledge")
    .filter((k) => k.productId === req.params.productId)
    .sort((a, b) => new Date(b.ctime) - new Date(a.ctime));
  res.json({ success: true, items });
});

// 添加文本知识
router.post("/:productId/text", (req, res) => {
  const { title, content, type } = req.body;
  if (!title || !content) return res.status(400).json({ success: false, message: "标题和内容必填" });

  const product = findById("products", req.params.productId);
  if (!product) return res.status(404).json({ success: false, message: "产品不存在" });

  const item = {
    id: genId("kb_"),
    productId: req.params.productId,
    productName: product.name,
    type: type || "text",
    title,
    content,
    fileName: "",
    filePath: "",
    fileUrl: "",
    mimeType: "text/plain",
    textContent: content,
    createdBy: req.user.username,
    ctime: new Date().toISOString(),
  };
  insert("knowledge", item);
  res.json({ success: true, item });
});

// 上传文件
router.post("/:productId/upload", upload.array("files", 10), async (req, res) => {
  const product = findById("products", req.params.productId);
  if (!product) return res.status(404).json({ success: false, message: "产品不存在" });

  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ success: false, message: "请选择文件" });
  }

  const items = req.files.map((file) => {
    // 修复 multer 中文文件名编码问题（latin1 -> utf8）
    let origName = file.originalname;
    try {
      origName = Buffer.from(file.originalname, "latin1").toString("utf8");
    } catch {}
    const category = categorizeFile(file.mimetype, origName);
    const textContent = extractTextContent(file.path, file.mimetype, origName);
    const relativePath = `/uploads/knowledge/${req.params.productId}/${file.filename}`;

    return {
      id: genId("kb_"),
      productId: req.params.productId,
      productName: product.name,
      type: category,
      title: origName,
      content: "",
      fileName: origName,
      filePath: file.path,
      fileUrl: relativePath,
      mimeType: file.mimetype,
      fileSize: file.size,
      textContent,
      createdBy: req.user.username,
      ctime: new Date().toISOString(),
    };
  });

  for (const item of items) {
    insert("knowledge", item);
  }

  res.json({ success: true, items });
});

// 更新知识条目
router.put("/:productId/:id", (req, res) => {
  const { title, content } = req.body;
  const updated = update("knowledge", req.params.id, { title, content, textContent: content });
  if (!updated) return res.status(404).json({ success: false, message: "知识条目不存在" });
  res.json({ success: true, item: updated });
});

// 删除知识条目
router.delete("/:productId/:id", (req, res) => {
  const item = findById("knowledge", req.params.id);
  if (item && item.filePath) {
    try { require("fs").unlinkSync(item.filePath); } catch {}
  }
  const ok = remove("knowledge", req.params.id);
  if (!ok) return res.status(404).json({ success: false, message: "知识条目不存在" });
  res.json({ success: true });
});

// AI 分析知识库，生成产品摘要
router.post("/:productId/analyze", async (req, res) => {
  const product = findById("products", req.params.productId);
  if (!product) return res.status(404).json({ success: false, message: "产品不存在" });

  const items = readTable("knowledge").filter((k) => k.productId === req.params.productId);
  if (items.length === 0) {
    return res.status(400).json({ success: false, message: "知识库为空，请先添加内容" });
  }

  // 汇总知识库内容
  const knowledgeText = items
    .map((item, i) => {
      const parts = [`【条目${i + 1}】${item.title}（类型：${item.type}）`];
      if (item.textContent) parts.push(`内容：${item.textContent.substring(0, 2000)}`);
      else if (item.content) parts.push(`内容：${item.content.substring(0, 2000)}`);
      else parts.push(`（${item.type}文件，无法提取文本）`);
      return parts.join("\n");
    })
    .join("\n\n");

  const prompt = `你是产品分析专家。请根据以下产品信息和知识库资料，生成一份全面的产品分析摘要。

【产品名称】${product.name}
【产品介绍】${product.info}
【核心优势】${product.advantage}
【适用人群】${product.crowd}
【价格】${product.price}

【知识库资料】
${knowledgeText}

请输出JSON：
{
  "productSummary": "产品综合描述（200字内）",
  "coreFeatures": ["核心功能1", "核心功能2", "核心功能3"],
  "sellingPoints": ["销售卖点1", "销售卖点2", "销售卖点3", "销售卖点4"],
  "targetAudience": ["目标人群1", "目标人群2", "目标人群3"],
  "usageScenarios": ["使用场景1", "使用场景2", "使用场景3"],
  "painPoints": ["用户痛点1", "痛点2", "痛点3"],
  "competitiveAdvantage": "竞争优势分析",
  "recommendedTone": "推荐营销语气和风格"
}

只输出JSON。`;

  try {
    const raw = await callLLM(prompt, { maxTokens: 2000 });
    const result = parseJSON(raw);

    // 保存分析结果到产品
    update("products", req.params.productId, {
      knowledgeSummary: result,
      knowledgeAnalyzedAt: new Date().toISOString(),
    });

    res.json({ success: true, summary: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 获取产品的知识库摘要（供其他模块使用）
export function getKnowledgeContext(productId) {
  const items = readTable("knowledge").filter((k) => k.productId === productId);
  if (items.length === 0) return "";

  const product = findById("products", productId);
  const summary = product?.knowledgeSummary;

  if (summary) {
    return `【AI 产品分析摘要】
产品描述：${summary.productSummary || ""}
核心功能：${(summary.coreFeatures || []).join("、")}
销售卖点：${(summary.sellingPoints || []).join("、")}
目标人群：${(summary.targetAudience || []).join("、")}
使用场景：${(summary.usageScenarios || []).join("、")}
用户痛点：${(summary.painPoints || []).join("、")}
竞争优势：${summary.competitiveAdvantage || ""}
推荐语气：${summary.recommendedTone || ""}`;
  }

  // 没有分析摘要时，直接使用知识库文本
  const textParts = items
    .filter((item) => item.textContent || item.content)
    .map((item) => `[${item.title}] ${item.textContent || item.content}`.substring(0, 1000));
  return textParts.length > 0 ? `【产品知识库】\n${textParts.join("\n")}` : "";
}

export default router;
