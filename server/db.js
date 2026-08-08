import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, "..", "data");

if (!existsSync(DATA_DIR)) {
  mkdirSync(DATA_DIR, { recursive: true });
}

const TABLES = ["users", "products", "scripts", "videos", "accounts", "publishes", "comments", "messages", "leads", "logs", "materials", "glossary", "traffic_config"];

for (const table of TABLES) {
  const file = join(DATA_DIR, `${table}.json`);
  if (!existsSync(file)) {
    writeFileSync(file, "[]", "utf-8");
  }
}

// 初始化默认管理员
const usersFile = join(DATA_DIR, "users.json");
const users = JSON.parse(readFileSync(usersFile, "utf-8"));
if (users.length === 0) {
  users.push({
    id: "u_admin",
    username: "admin",
    password: "admin123",
    role: "admin",
    name: "系统管理员",
    status: "active",
    ctime: new Date().toISOString(),
  });
  writeFileSync(usersFile, JSON.stringify(users, null, 2), "utf-8");
}

export function readTable(name) {
  const file = join(DATA_DIR, `${name}.json`);
  if (!existsSync(file)) return [];
  return JSON.parse(readFileSync(file, "utf-8"));
}

export function writeTable(name, data) {
  const file = join(DATA_DIR, `${name}.json`);
  writeFileSync(file, JSON.stringify(data, null, 2), "utf-8");
}

export function insert(name, record) {
  const data = readTable(name);
  data.push(record);
  writeTable(name, data);
  return record;
}

export function update(name, id, patch) {
  const data = readTable(name);
  const idx = data.findIndex((r) => r.id === id);
  if (idx === -1) return null;
  data[idx] = { ...data[idx], ...patch };
  writeTable(name, data);
  return data[idx];
}

export function remove(name, id) {
  const data = readTable(name);
  const filtered = data.filter((r) => r.id !== id);
  writeTable(name, filtered);
  return filtered.length < data.length;
}

export function findById(name, id) {
  return readTable(name).find((r) => r.id === id);
}

export function genId(prefix = "") {
  return `${prefix}${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
