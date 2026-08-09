import { Router } from "express";
import { readTable, insert, update, remove, findById, genId } from "../db.js";
import { authMiddleware, requireRole } from "../auth.js";

const router = Router();
router.use(authMiddleware);

// ===== 账号管理 =====
router.get("/accounts", (req, res) => {
  const { platform, group } = req.query;
  let accounts = readTable("accounts");
  if (platform) accounts = accounts.filter((a) => a.platform === platform);
  if (group) accounts = accounts.filter((a) => a.group === group);
  res.json({ success: true, accounts });
});

router.post("/accounts", (req, res) => {
  const { platform, username, group } = req.body;
  if (!platform || !username) return res.status(400).json({ success: false, message: "平台和账号名必填" });
  const account = {
    id: genId("acc_"),
    platform,
    username,
    group: group || "国内",
    avatar: "",
    token: "",
    status: "authorized",
    createdBy: req.user.username,
    ctime: new Date().toISOString(),
  };
  insert("accounts", account);
  res.json({ success: true, account });
});

router.delete("/accounts/:id", (req, res) => {
  remove("accounts", req.params.id);
  res.json({ success: true });
});

// ===== 发布任务 =====
router.get("/tasks", (req, res) => {
  const { status, page = 1, pageSize = 20 } = req.query;
  let tasks = readTable("publishes");
  if (status) tasks = tasks.filter((t) => t.status === status);
  tasks.sort((a, b) => new Date(b.ctime) - new Date(a.ctime));
  const total = tasks.length;
  const start = (page - 1) * pageSize;
  res.json({
    success: true,
    total,
    page: Number(page),
    pageSize: Number(pageSize),
    tasks: tasks.slice(start, start + Number(pageSize)),
  });
});

router.post("/tasks", (req, res) => {
  const { videoId, accountIds, type, scheduledTime, copywriting } = req.body;
  if (!videoId || !accountIds?.length) return res.status(400).json({ success: false, message: "视频和账号必填" });
  const video = findById("videos", videoId);
  if (!video) return res.status(404).json({ success: false, message: "视频不存在" });

  const task = {
    id: genId("pub_"),
    videoId,
    videoTitle: video.productName,
    accountIds,
    type: type || "immediate",
    scheduledTime: scheduledTime || null,
    copywriting: copywriting || "",
    status: type === "scheduled" ? "scheduled" : "publishing",
    results: [],
    createdBy: req.user.username,
    ctime: new Date().toISOString(),
  };
  insert("publishes", task);

  // 模拟发布
  if (task.status === "publishing") {
    setTimeout(() => {
      const accounts = readTable("accounts");
      const results = accountIds.map((aid) => {
        const acc = accounts.find((a) => a.id === aid);
        return {
          accountId: aid,
          platform: acc?.platform || "unknown",
          username: acc?.username || "",
          status: "success",
          url: `https://example.com/post_${aid}`,
        };
      });
      update("publishes", task.id, { status: "published", results });
    }, 2000);
  }

  res.json({ success: true, task });
});

router.post("/tasks/:id/retry", (req, res) => {
  update("publishes", req.params.id, { status: "publishing" });
  setTimeout(() => {
    update("publishes", req.params.id, { status: "published" });
  }, 2000);
  res.json({ success: true });
});

// ===== 排期日历 =====
router.get("/calendar", (req, res) => {
  const { month } = req.query;
  let tasks = readTable("publishes").filter((t) => t.scheduledTime);
  if (month) {
    tasks = tasks.filter((t) => t.scheduledTime?.startsWith(month));
  }
  res.json({ success: true, calendar: tasks });
});

// ===== 发布记录 =====
router.get("/records", (req, res) => {
  const { platform, status, page = 1, pageSize = 20 } = req.query;
  let records = readTable("publishes");
  if (status) records = records.filter((r) => r.status === status);
  records.sort((a, b) => new Date(b.ctime) - new Date(a.ctime));
  const total = records.length;
  const start = (page - 1) * pageSize;
  res.json({
    success: true,
    total,
    page: Number(page),
    pageSize: Number(pageSize),
    records: records.slice(start, start + Number(pageSize)),
  });
});

export default router;
