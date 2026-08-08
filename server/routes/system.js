import { Router } from "express";
import { readTable, insert, update, remove, genId } from "../db.js";
import { authMiddleware, requireRole } from "../auth.js";
import multer from "multer";
import { join, dirname, extname } from "path";
import { fileURLToPath } from "url";
import { existsSync, mkdirSync } from "fs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const matUploadDir = join(__dirname, "..", "public", "uploads", "materials");
if (!existsSync(matUploadDir)) mkdirSync(matUploadDir, { recursive: true });

const matStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, matUploadDir),
  filename: (req, file, cb) => cb(null, `${Date.now()}_${Math.random().toString(36).slice(2, 8)}${extname(file.originalname)}`),
});

const matUpload = multer({
  storage: matStorage,
  limits: { fileSize: 200 * 1024 * 1024 },
});

const router = Router();
router.use(authMiddleware);

// ===== 用户管理 =====
router.get("/users", requireRole("admin"), (req, res) => {
  const users = readTable("users").map((u) => ({ ...u, password: undefined }));
  res.json({ success: true, users });
});

router.post("/users", requireRole("admin"), (req, res) => {
  const { username, password, name, role } = req.body;
  if (!username || !password) return res.status(400).json({ success: false, message: "用户名密码必填" });
  const users = readTable("users");
  if (users.find((u) => u.username === username)) {
    return res.status(400).json({ success: false, message: "用户名已存在" });
  }
  const user = {
    id: genId("u_"),
    username,
    password,
    name: name || username,
    role: role || "operator",
    status: "active",
    ctime: new Date().toISOString(),
  };
  insert("users", user);
  res.json({ success: true, user: { ...user, password: undefined } });
});

router.put("/users/:id", requireRole("admin"), (req, res) => {
  const { name, role, status, password } = req.body;
  const patch = { name, role, status };
  if (password) patch.password = password;
  const updated = update("users", req.params.id, patch);
  if (!updated) return res.status(404).json({ success: false, message: "用户不存在" });
  res.json({ success: true, user: { ...updated, password: undefined } });
});

router.delete("/users/:id", requireRole("admin"), (req, res) => {
  remove("users", req.params.id);
  res.json({ success: true });
});

// ===== 话术库/违禁词 =====
router.get("/glossary", (req, res) => {
  const { type } = req.query;
  let glossary = readTable("glossary");
  if (type) glossary = glossary.filter((g) => g.type === type);
  res.json({ success: true, glossary });
});

router.post("/glossary", requireRole("admin", "reviewer"), (req, res) => {
  const { word, type, category } = req.body;
  if (!word || !type) return res.status(400).json({ success: false, message: "词条和类型必填" });
  const item = {
    id: genId("g_"),
    word,
    type,
    category: category || "",
    ctime: new Date().toISOString(),
  };
  insert("glossary", item);
  res.json({ success: true, item });
});

router.delete("/glossary/:id", requireRole("admin", "reviewer"), (req, res) => {
  remove("glossary", req.params.id);
  res.json({ success: true });
});

// ===== 操作日志 =====
router.get("/logs", (req, res) => {
  const { page = 1, pageSize = 50 } = req.query;
  let logs = readTable("logs");
  logs.sort((a, b) => new Date(b.ctime) - new Date(a.ctime));
  const total = logs.length;
  const start = (page - 1) * pageSize;
  res.json({
    success: true,
    total,
    page: Number(page),
    pageSize: Number(pageSize),
    logs: logs.slice(start, start + Number(pageSize)),
  });
});

// ===== 素材库 =====
router.get("/materials", (req, res) => {
  const { type, productId } = req.query;
  let materials = readTable("materials");
  if (type) materials = materials.filter((m) => m.type === type);
  if (productId) materials = materials.filter((m) => m.productId === productId);
  materials.sort((a, b) => new Date(b.ctime) - new Date(a.ctime));
  res.json({ success: true, materials });
});

// 上传素材文件
router.post("/materials/upload", matUpload.array("files", 10), (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ success: false, message: "请选择文件" });
  }

  const productId = req.body.productId || "";
  if (!productId) {
    return res.status(400).json({ success: false, message: "请先选择产品" });
  }

  const items = req.files.map((file) => {
    const ext = extname(file.originalname).toLowerCase();
    // 修复 multer 中文文件名编码问题（latin1 -> utf8）
    let fileName = file.originalname;
    try {
      fileName = Buffer.from(file.originalname, "latin1").toString("utf8");
    } catch {}

    let type = "image";
    if (ext.match(/\.(mp4|webm|mov|avi|mkv)$/)) type = "video";
    else if (ext.match(/\.(mp3|wav|ogg|aac|flac)$/)) type = "music";
    else if (ext.match(/\.(png|jpg|jpeg|gif|webp|bmp|svg)$/)) type = "image";

    return {
      id: genId("mat_"),
      productId,
      name: fileName,
      type,
      url: `/uploads/materials/${file.filename}`,
      fileName: fileName,
      filePath: file.path,
      fileSize: file.size,
      mimeType: file.mimetype,
      createdBy: req.user.username,
      ctime: new Date().toISOString(),
    };
  });

  for (const item of items) {
    insert("materials", item);
  }

  res.json({ success: true, materials: items });
});

router.post("/materials", (req, res) => {
  const { name, type, url, productId } = req.body;
  if (!name || !type) return res.status(400).json({ success: false, message: "名称和类型必填" });
  const material = {
    id: genId("mat_"),
    productId: productId || "",
    name,
    type,
    url: url || "",
    createdBy: req.user.username,
    ctime: new Date().toISOString(),
  };
  insert("materials", material);
  res.json({ success: true, material });
});

router.delete("/materials/:id", (req, res) => {
  remove("materials", req.params.id);
  res.json({ success: true });
});

export default router;
