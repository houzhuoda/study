import { Router } from "express";
import jwt from "jsonwebtoken";
import { readTable, insert, genId } from "../db.js";
import { signToken } from "../auth.js";

const router = Router();

router.post("/login", (req, res) => {
  const { username, password } = req.body;
  const users = readTable("users");
  const user = users.find(
    (u) => u.username === username && u.password === password && u.status === "active"
  );
  if (!user) {
    return res.status(401).json({ success: false, message: "用户名或密码错误" });
  }
  const token = signToken(user);
  res.json({
    success: true,
    token,
    user: { id: user.id, username: user.username, role: user.role, name: user.name },
  });
});

router.post("/logout", (req, res) => {
  res.json({ success: true });
});

router.get("/me", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.json({ success: false });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "smms-jwt-secret-2026");
    res.json({ success: true, user: decoded });
  } catch {
    res.json({ success: false });
  }
});

export default router;
