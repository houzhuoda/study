import { Router } from "express";
import { readTable, insert, update, findById, genId } from "../db.js";
import { authMiddleware } from "../auth.js";
import { callLLM, parseJSON } from "../llm.js";

const router = Router();
router.use(authMiddleware);

// ===== 评论管理 =====
router.get("/comments", (req, res) => {
  const { platform, intent, replyStatus, page = 1, pageSize = 20 } = req.query;
  let comments = readTable("comments");
  if (platform) comments = comments.filter((c) => c.platform === platform);
  if (intent) comments = comments.filter((c) => c.intent === intent);
  if (replyStatus) comments = comments.filter((c) => c.replyStatus === replyStatus);
  comments.sort((a, b) => new Date(b.ctime) - new Date(a.ctime));
  const total = comments.length;
  const start = (page - 1) * pageSize;
  res.json({
    success: true,
    total,
    page: Number(page),
    pageSize: Number(pageSize),
    comments: comments.slice(start, start + Number(pageSize)),
  });
});

router.post("/comments/:id/reply", async (req, res) => {
  const { reply, useAI } = req.body;
  const comment = findById("comments", req.params.id);
  if (!comment) return res.status(404).json({ success: false, message: "评论不存在" });

  let finalReply = reply;
  if (useAI && !reply) {
    try {
      const prompt = `你是社媒运营。请针对以下评论生成一条简短友好的回复。

【产品】${comment.productName || ""}
【评论内容】${comment.content}
【评论用户】${comment.user}

回复要求：简短、友好、自然引导关注或了解产品。只输出回复内容。`;
      finalReply = await callLLM(prompt, { maxTokens: 200 });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  update("comments", req.params.id, {
    reply: finalReply,
    replyStatus: "replied",
    repliedBy: req.user.username,
    repliedAt: new Date().toISOString(),
  });
  res.json({ success: true, reply: finalReply });
});

router.post("/comments/:id/mark-lead", (req, res) => {
  const comment = findById("comments", req.params.id);
  if (!comment) return res.status(404).json({ success: false, message: "评论不存在" });
  const lead = {
    id: genId("lead_"),
    source: `${comment.platform}评论`,
    contact: "",
    demand: comment.content,
    intent: comment.intent || "medium",
    status: "new",
    productId: comment.productId || "",
    productName: comment.productName || "",
    commentId: comment.id,
    ctime: new Date().toISOString(),
  };
  insert("leads", lead);
  update("comments", req.params.id, { replyStatus: "converted" });
  res.json({ success: true, lead });
});

// ===== 私信管理 =====
router.get("/messages", (req, res) => {
  const { platform, status, page = 1, pageSize = 20 } = req.query;
  let messages = readTable("messages");
  if (platform) messages = messages.filter((m) => m.platform === platform);
  if (status) messages = messages.filter((m) => m.status === status);
  messages.sort((a, b) => new Date(b.ctime) - new Date(a.ctime));
  const total = messages.length;
  const start = (page - 1) * pageSize;
  res.json({
    success: true,
    total,
    page: Number(page),
    pageSize: Number(pageSize),
    messages: messages.slice(start, start + Number(pageSize)),
  });
});

router.post("/messages/:id/reply", async (req, res) => {
  const { reply, useAI } = req.body;
  const msg = findById("messages", req.params.id);
  if (!msg) return res.status(404).json({ success: false, message: "私信不存在" });

  let finalReply = reply;
  if (useAI && !reply) {
    try {
      const prompt = `你是社媒客服。请回复以下私信。

【产品】${msg.productName || ""}
【私信内容】${msg.content}
【用户】${msg.user}

回复要求：专业、友好、引导了解产品或留下联系方式。只输出回复内容。`;
      finalReply = await callLLM(prompt, { maxTokens: 300 });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  update("messages", req.params.id, {
    reply: finalReply,
    status: "replied",
    repliedBy: req.user.username,
    repliedAt: new Date().toISOString(),
  });
  res.json({ success: true, reply: finalReply });
});

// ===== 线索列表 =====
router.get("/leads", (req, res) => {
  const { intent, status, source, page = 1, pageSize = 20 } = req.query;
  let leads = readTable("leads");
  if (intent) leads = leads.filter((l) => l.intent === intent);
  if (status) leads = leads.filter((l) => l.status === status);
  if (source) leads = leads.filter((l) => l.source.includes(source));
  leads.sort((a, b) => new Date(b.ctime) - new Date(a.ctime));
  const total = leads.length;
  const start = (page - 1) * pageSize;
  res.json({
    success: true,
    total,
    page: Number(page),
    pageSize: Number(pageSize),
    leads: leads.slice(start, start + Number(pageSize)),
  });
});

router.put("/leads/:id", (req, res) => {
  const updated = update("leads", req.params.id, req.body);
  if (!updated) return res.status(404).json({ success: false, message: "线索不存在" });
  res.json({ success: true, lead: updated });
});

export default router;
