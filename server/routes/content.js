import { Router } from "express";
import { readTable, insert, update, remove, findById, genId } from "../db.js";
import { authMiddleware, requireRole } from "../auth.js";
import { callLLM, parseJSON } from "../llm.js";
import { getKnowledgeContext } from "./knowledge.js";

const router = Router();
router.use(authMiddleware);

// ===== 卖点挖掘 =====
router.get("/selling-points", (req, res) => {
  const { productId, page = 1, pageSize = 20 } = req.query;
  let items = readTable("sellingPoints");
  if (productId) items = items.filter((s) => s.productId === productId);
  items.sort((a, b) => new Date(b.ctime) - new Date(a.ctime));
  const total = items.length;
  const start = (page - 1) * pageSize;
  res.json({ success: true, total, items: items.slice(start, start + Number(pageSize)) });
});

router.get("/selling-points/:id", (req, res) => {
  const item = findById("sellingPoints", req.params.id);
  if (!item) return res.status(404).json({ success: false, message: "记录不存在" });
  res.json({ success: true, sellingPoints: item });
});

router.delete("/selling-points/:id", (req, res) => {
  const ok = remove("sellingPoints", req.params.id);
  if (!ok) return res.status(404).json({ success: false, message: "记录不存在" });
  res.json({ success: true });
});

router.post("/selling-points", async (req, res) => {
  const { productId, industry, platform, language } = req.body;
  const product = findById("products", productId);
  if (!product) return res.status(404).json({ success: false, message: "产品不存在" });

  const prompt = `你是营销专家。请根据以下产品信息，挖掘营销卖点。

【产品名称】${product.name}
【产品介绍】${product.info}
【核心优势】${product.advantage}
【适用人群】${product.crowd}
【价格】${product.price}
【行业】${industry || "通用"}
【目标平台】${platform || "抖音"}
【语言】${language || "中文"}
${getKnowledgeContext(productId) ? `\n${getKnowledgeContext(productId)}` : ""}

请输出JSON：
{
  "coreSellingPoints": ["卖点1", "卖点2", "卖点3", "卖点4"],
  "painPoints": ["痛点1", "痛点2", "痛点3"],
  "scenarios": ["使用场景1", "场景2", "场景3"],
  "differentiation": "差异化价值描述",
  "conversionPitch": ["转化话术1", "话术2", "话术3"]
}

只输出JSON。`;

  try {
    const raw = await callLLM(prompt, { maxTokens: 1500 });
    const result = parseJSON(raw);
    const record = {
      id: genId("sp_"),
      productId,
      productName: product.name,
      industry,
      platform,
      language,
      ...result,
      createdBy: req.user.username,
      ctime: new Date().toISOString(),
    };
    insert("sellingPoints", record);
    res.json({ success: true, sellingPoints: record });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ===== 脚本生成 =====
const SCRIPT_TEMPLATES = [
  { id: "voiceover", name: "口播", desc: "直接口播介绍产品" },
  { id: "review", name: "测评", desc: "以测评角度展示产品" },
  { id: "seeding", name: "种草", desc: "种草推荐风格" },
  { id: "promo", name: "促销", desc: "促销活动风格" },
  { id: "qa", name: "问答", desc: "问答互动形式" },
  { id: "story", name: "剧情", desc: "剧情故事植入" },
];

router.get("/templates", (req, res) => {
  res.json({ success: true, templates: SCRIPT_TEMPLATES });
});

router.post("/scripts", async (req, res) => {
  const { productId, templateId, platform, duration, language, ctaEnabled, sellingPoints } = req.body;
  const product = findById("products", productId);
  if (!product) return res.status(404).json({ success: false, message: "产品不存在" });

  const template = SCRIPT_TEMPLATES.find((t) => t.id === templateId) || SCRIPT_TEMPLATES[0];
  const dur = duration || "30";
  const plat = platform || "抖音";
  const lang = language || "中文";

  const prompt = `你是专业短视频营销编剧。请生成一条${plat}竖屏短视频脚本（9:16，时长${dur}秒）。

【产品】${product.name}
【产品介绍】${product.info}
【核心优势】${product.advantage || product.info}
【适用人群】${product.crowd}
【卖点】${sellingPoints || product.advantage}
【脚本类型】${template.name}
【语言】${lang}
${getKnowledgeContext(productId) ? `\n${getKnowledgeContext(productId)}` : ""}
${ctaEnabled === false ? "" : "【要求结尾引导订阅/关注】"}

请输出JSON：
{
  "title": "视频标题",
  "hook": "前3秒钩子文案",
  "scenes": [
    { "scene": 1, "duration": "0-5s", "narration": "口播文案", "subtitle": "字幕", "visual": "画面描述" }
  ],
  "cta": "结尾行动指令",
  "hashtags": ["标签1", "标签2", "标签3"],
  "copywriting": "社媒发布文案（标题+正文+话题）"
}

只输出JSON。`;

  try {
    const raw = await callLLM(prompt, { maxTokens: 2000 });
    const script = parseJSON(raw);
    const record = {
      id: genId("script_"),
      productId,
      productName: product.name,
      templateId: template.id,
      templateName: template.name,
      platform: plat,
      duration: dur,
      language: lang,
      content: script,
      status: "draft",
      createdBy: req.user.username,
      ctime: new Date().toISOString(),
    };
    insert("scripts", record);
    res.json({ success: true, script: record });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ===== 脚本管理 =====
router.get("/scripts", (req, res) => {
  const { keyword, platform, status, productId, page = 1, pageSize = 20 } = req.query;
  let scripts = readTable("scripts");
  if (keyword) scripts = scripts.filter((s) => s.content?.title?.includes(keyword) || s.productName.includes(keyword));
  if (platform) scripts = scripts.filter((s) => s.platform === platform);
  if (status) scripts = scripts.filter((s) => s.status === status);
  if (productId) scripts = scripts.filter((s) => s.productId === productId);
  scripts.sort((a, b) => new Date(b.ctime) - new Date(a.ctime));
  const total = scripts.length;
  const start = (page - 1) * pageSize;
  res.json({
    success: true,
    total,
    page: Number(page),
    pageSize: Number(pageSize),
    scripts: scripts.slice(start, start + Number(pageSize)),
  });
});

router.get("/scripts/:id", (req, res) => {
  const script = findById("scripts", req.params.id);
  if (!script) return res.status(404).json({ success: false, message: "脚本不存在" });
  res.json({ success: true, script });
});

router.put("/scripts/:id", (req, res) => {
  const updated = update("scripts", req.params.id, { content: req.body.content, ...req.body });
  if (!updated) return res.status(404).json({ success: false, message: "脚本不存在" });
  res.json({ success: true, script: updated });
});

router.delete("/scripts/:id", (req, res) => {
  const ok = remove("scripts", req.params.id);
  if (!ok) return res.status(404).json({ success: false, message: "脚本不存在" });
  res.json({ success: true });
});

// ===== 审核流程 =====
router.post("/scripts/:id/submit", (req, res) => {
  const updated = update("scripts", req.params.id, { status: "pending" });
  if (!updated) return res.status(404).json({ success: false, message: "脚本不存在" });
  res.json({ success: true, script: updated });
});

router.post("/scripts/:id/audit", requireRole("admin", "reviewer"), (req, res) => {
  const { action, reason } = req.body;
  const status = action === "approve" ? "approved" : "rejected";
  const updated = update("scripts", req.params.id, { status, auditReason: reason || "", auditedBy: req.user.username });
  if (!updated) return res.status(404).json({ success: false, message: "脚本不存在" });
  res.json({ success: true, script: updated });
});

// ===== 违禁词检测 =====
router.post("/check-words", (req, res) => {
  const { text } = req.body;
  const glossary = readTable("glossary");
  const bannedWords = glossary.filter((g) => g.type === "banned").map((g) => g.word);
  const found = bannedWords.filter((w) => text?.includes(w));
  res.json({ success: true, hasBanned: found.length > 0, bannedWords: found });
});

// ===== AI 对话优化脚本 =====
router.post("/scripts/:id/chat", async (req, res) => {
  const { message, history } = req.body;
  const script = findById("scripts", req.params.id);
  if (!script) return res.status(404).json({ success: false, message: "脚本不存在" });
  if (!message) return res.status(400).json({ success: false, message: "请输入消息" });

  const scriptJson = JSON.stringify(script.content, null, 2);

  // 构建对话历史
  const messages = [
    {
      role: "system",
      content: `你是一位专业的短视频营销编剧助手。用户正在和你一起优化一个短视频脚本。

当前脚本内容（JSON格式）：
${scriptJson}

你的职责：
1. 根据用户的反馈优化脚本风格、内容、结构
2. 让脚本更生动自然、有故事感、引人入胜，避免刻板生硬
3. 保持脚本的JSON结构不变（title, hook, scenes[], cta, hashtags[], copywriting）
4. 每次回复都输出完整的优化后脚本JSON，并附带一段简短的修改说明

输出格式：
先输出修改说明（1-2句话），然后输出 --- 分隔符，最后输出完整的JSON脚本。

示例输出格式：
将开场改为更口语化的表达，增加了场景互动感。
---
{
  "title": "...",
  "hook": "...",
  "scenes": [...],
  "cta": "...",
  "hashtags": [...],
  "copywriting": "..."
}

只输出修改说明和JSON，不要输出其他内容。`,
    },
  ];

  // 添加历史对话（最多保留最近 6 轮）
  if (history && Array.isArray(history)) {
    const recent = history.slice(-6);
    for (const h of recent) {
      messages.push({ role: h.role, content: h.content });
    }
  }

  // 添加当前用户消息
  messages.push({ role: "user", content: message });

  try {
    const apiKey = process.env.OPENAI_API_KEY;
    const baseUrl = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";
    const model = process.env.OPENAI_MODEL || "gpt-4o";

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.85,
        max_tokens: 2500,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      return res.status(500).json({ success: false, message: `AI 对话失败: ${response.status}` });
    }

    const data = await response.json();
    const reply = data.choices[0].message.content;

    // 解析回复：分离修改说明和 JSON
    let explanation = "";
    let newContent = null;

    const separatorIdx = reply.indexOf("---");
    if (separatorIdx !== -1) {
      explanation = reply.substring(0, separatorIdx).trim();
      const jsonPart = reply.substring(separatorIdx + 3).trim();
      try {
        const cleaned = jsonPart.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
        newContent = JSON.parse(cleaned);
      } catch {
        // JSON 解析失败，尝试从整个回复中提取
        try {
          newContent = parseJSON(reply);
        } catch {
          // 无法解析 JSON，只返回文本回复
        }
      }
    } else {
      // 没有分隔符，尝试直接解析 JSON
      try {
        newContent = parseJSON(reply);
      } catch {
        explanation = reply;
      }
    }

    // 如果成功解析出新内容，更新脚本
    if (newContent) {
      update("scripts", script.id, { content: newContent });
    }

    res.json({
      success: true,
      reply: explanation || "已优化脚本",
      content: newContent,
      script: { ...script, content: newContent || script.content },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
