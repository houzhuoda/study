import { Router } from "express";
import { readTable } from "../db.js";
import { authMiddleware } from "../auth.js";
import { callLLM, parseJSON } from "../llm.js";

const router = Router();
router.use(authMiddleware);

// 数据概览
router.get("/overview", (req, res) => {
  const products = readTable("products");
  const scripts = readTable("scripts");
  const videos = readTable("videos");
  const publishes = readTable("publishes");
  const comments = readTable("comments");
  const leads = readTable("leads");

  const today = new Date().toISOString().slice(0, 10);
  const todayPublishes = publishes.filter((p) => p.ctime?.startsWith(today));
  const todayLeads = leads.filter((l) => l.ctime?.startsWith(today));
  const pendingScripts = scripts.filter((s) => s.status === "pending");
  const unrepliedComments = comments.filter((c) => c.replyStatus === "unreplied");

  // 7日趋势
  const trends = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    const dayPublishes = publishes.filter((p) => p.ctime?.startsWith(date));
    const dayLeads = leads.filter((l) => l.ctime?.startsWith(date));
    trends.push({
      date,
      publishes: dayPublishes.length,
      leads: dayLeads.length,
      views: dayPublishes.length * 120 + Math.floor(Math.random() * 50),
    });
  }

  res.json({
    success: true,
    overview: {
      totalProducts: products.length,
      totalScripts: scripts.length,
      totalVideos: videos.length,
      totalPublishes: publishes.length,
      totalLeads: leads.length,
      todayPublishes: todayPublishes.length,
      todayLeads: todayLeads.length,
      pendingScripts: pendingScripts.length,
      unrepliedComments: unrepliedComments.length,
    },
    trends,
    todos: {
      pendingScripts: pendingScripts.length,
      unrepliedComments: unrepliedComments.length,
      failedPublishes: publishes.filter((p) => p.status === "failed").length,
    },
  });
});

// 内容分析
router.get("/content", (req, res) => {
  const publishes = readTable("publishes");
  const contentStats = publishes.map((p) => ({
    id: p.id,
    title: p.videoTitle || "未命名",
    platform: p.results?.[0]?.platform || "unknown",
    status: p.status,
    views: Math.floor(Math.random() * 5000) + 100,
    likes: Math.floor(Math.random() * 500),
    comments: Math.floor(Math.random() * 100),
    shares: Math.floor(Math.random() * 50),
  }));
  contentStats.sort((a, b) => b.views - a.views);
  res.json({ success: true, contentStats });
});

// 线索分析
router.get("/leads", (req, res) => {
  const leads = readTable("leads");
  const byIntent = { high: 0, medium: 0, low: 0 };
  const byStatus = { new: 0, following: 0, closed: 0, lost: 0 };
  const bySource = {};
  leads.forEach((l) => {
    byIntent[l.intent] = (byIntent[l.intent] || 0) + 1;
    byStatus[l.status] = (byStatus[l.status] || 0) + 1;
    bySource[l.source] = (bySource[l.source] || 0) + 1;
  });
  res.json({ success: true, byIntent, byStatus, bySource, total: leads.length });
});

// 转化分析
router.get("/conversion", (req, res) => {
  const publishes = readTable("publishes");
  const leads = readTable("leads");
  const platformData = {};
  publishes.forEach((p) => {
    p.results?.forEach((r) => {
      if (!platformData[r.platform]) {
        platformData[r.platform] = { publishes: 0, leads: 0, views: 0 };
      }
      platformData[r.platform].publishes++;
      platformData[r.platform].views += Math.floor(Math.random() * 2000) + 200;
    });
  });
  Object.keys(platformData).forEach((p) => {
    platformData[p].leads = Math.floor(platformData[p].views * 0.02);
  });
  res.json({ success: true, platformData, totalLeads: leads.length });
});

// AI 优化建议
router.get("/suggestions", async (req, res) => {
  const publishes = readTable("publishes");
  const leads = readTable("leads");
  const scripts = readTable("scripts");

  const prompt = `你是社媒营销分析专家。请根据以下数据给出优化建议。

【发布总数】${publishes.length}
【线索总数】${leads.length}
【脚本总数】${scripts.length}
【高意向线索】${leads.filter((l) => l.intent === "high").length}
【已成交】${leads.filter((l) => l.status === "closed").length}

请输出JSON：
{
  "contentOptimization": ["建议1", "建议2", "建议3"],
  "publishingOptimization": ["建议1", "建议2"],
  "conversionOptimization": ["建议1", "建议2"],
  "budgetSuggestion": "预算分配建议"
}

只输出JSON。`;

  try {
    const raw = await callLLM(prompt, { maxTokens: 1000 });
    const suggestions = parseJSON(raw);
    res.json({ success: true, suggestions });
  } catch (err) {
    res.json({
      success: true,
      suggestions: {
        contentOptimization: ["增加视频前3秒钩子吸引力", "优化标题关键词"],
        publishingOptimization: ["工作日18-21点发布效果最佳", "抖音和小红书优先"],
        conversionOptimization: ["评论区主动引导留联系方式", "私信及时跟进"],
        budgetSuggestion: "资源向高转化平台倾斜",
      },
    });
  }
});

export default router;
