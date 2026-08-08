import { Router } from "express";
import { readTable, insert, update, remove, genId } from "../db.js";
import { authMiddleware } from "../auth.js";

const router = Router();

router.use(authMiddleware);

router.get("/", (req, res) => {
  const { keyword, status, page = 1, pageSize = 20 } = req.query;
  let products = readTable("products");
  if (keyword) {
    products = products.filter(
      (p) => p.name.includes(keyword) || (p.info || "").includes(keyword)
    );
  }
  if (status) {
    products = products.filter((p) => p.status === status);
  }
  products.sort((a, b) => new Date(b.ctime) - new Date(a.ctime));
  const total = products.length;
  const start = (page - 1) * pageSize;
  res.json({
    success: true,
    total,
    page: Number(page),
    pageSize: Number(pageSize),
    products: products.slice(start, start + Number(pageSize)),
  });
});

router.get("/:id", (req, res) => {
  const products = readTable("products");
  const product = products.find((p) => p.id === req.params.id);
  if (!product) return res.status(404).json({ success: false, message: "产品不存在" });
  res.json({ success: true, product });
});

router.post("/", (req, res) => {
  const { name, info, advantage, crowd, price, category, image } = req.body;
  if (!name) return res.status(400).json({ success: false, message: "产品名称必填" });
  const product = {
    id: genId("prod_"),
    name,
    info: info || "",
    advantage: advantage || "",
    crowd: crowd || "",
    price: price || "",
    category: category || "",
    image: image || "",
    status: "active",
    createdBy: req.user.username,
    ctime: new Date().toISOString(),
  };
  insert("products", product);
  res.json({ success: true, product });
});

router.put("/:id", (req, res) => {
  const updated = update("products", req.params.id, req.body);
  if (!updated) return res.status(404).json({ success: false, message: "产品不存在" });
  res.json({ success: true, product: updated });
});

router.delete("/:id", (req, res) => {
  const ok = remove("products", req.params.id);
  if (!ok) return res.status(404).json({ success: false, message: "产品不存在" });
  res.json({ success: true });
});

export default router;
