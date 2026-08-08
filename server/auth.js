import jwt from "jsonwebtoken";
import { readTable, findById } from "./db.js";

const JWT_SECRET = process.env.JWT_SECRET || "smms-jwt-secret-2026";

export function signToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username, role: user.role, name: user.name },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

export function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) {
    return res.status(401).json({ success: false, message: "未登录" });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ success: false, message: "登录已过期" });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "未登录" });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "无权限" });
    }
    next();
  };
}
