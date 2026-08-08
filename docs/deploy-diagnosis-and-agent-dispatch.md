# 线上故障诊断 + 本地 Agent Dispatch / 协作规范

适用仓库：`houzhuoda/study`（前端 Vercel，后端 Render `https://study-0m1p.onrender.com`）

---

## 一、诊断结论

排查方式：本地 clone 后通读 `frontend/src`、`backend/server.js`，本地 `vite build && vite preview` 复现，并直接对线上 Render 后端发起 API 探测。

### 1. 后端冷启动（最可能的“页面闪退 / 后台进不去”主因）

- Render 免费实例在无流量约 15 分钟后休眠，下一次请求需要重新拉起。实测冷请求 `GET /api/products` 耗时 **12.3s**（休眠更久时通常 30–60s）。
- 前端所有请求都是裸 `axios`，**没有 timeout、没有 loading 态、没有错误 UI**：
  - `Home.jsx` / `Products.jsx` 的 catch 只有 `console.error`，失败后 `categories`/`products` 保持空数组 → 页面骨架渲染出来但内容区全空，视觉上就是“闪一下就没了”。
  - `AdminLogin` 提交后要等整个冷启动才返回；浏览器/网关先断连时 `login()` 直接落到 catch → 提示 `Login failed`，即“后台无法进入”。
- 结论：**这是可用性问题而非代码逻辑错误**，但当前代码把它放大成了“白屏”。

证据：`frontend/src/pages/Home.jsx:16-31`、`frontend/src/contexts/CartContext.jsx:23-30`、`frontend/src/contexts/AuthContext.jsx:23-40`。

### 2. Render 免费实例文件系统是临时的 —— 后台改的数据会“丢”

`backend/server.js` 用 `fs.writeFileSync` 把商品/分类写回 `data/*.json`，图片写入 `public/uploads`。实例休眠/重启/重新部署后磁盘回到镜像初始状态：

- 后台新增/编辑的商品、分类全部回滚；
- 上传的图片 404。

看起来就像“后台白干了 / 后台坏了”。必须换成外部存储（数据库 + 对象存储），或至少挂 Render Persistent Disk（付费）。

### 3. 上传图片返回相对路径 —— 线上必然是坏图

```js
// backend/server.js:293-305
const imageUrl = `/uploads/${filename}`;
res.json({ imageUrl });
```

前端 `<img src={product.image} />` 在 Vercel 域名下解析成 `https://<vercel-domain>/uploads/xxx`，而 `frontend/vercel.json` 的 SPA rewrite 会把它重写成 `index.html`（返回 200 的 HTML），于是图片永远加载失败且不易察觉。应返回后端绝对 URL 或对象存储 URL。

### 4. Vercel 上挂了两个项目，其中一个在部署 Express 后端且一直失败

从本仓库 PR 的 Vercel 集成回包可以确认，同一个仓库绑了两个 Vercel 项目：

| 项目 | Root Directory | 状态 |
| --- | --- | --- |
| `study` | `frontend` | 正常构建（`frontend/vercel.json` 的 SPA rewrite 因此是生效的） |
| `study-d2f8` | `backend` | **每次部署都 FAILED** |

`backend/` 是一个 `app.listen()` 的常驻 Express 进程，没有 serverless 入口（没有 `api/` 目录、没有 `backend/vercel.json`），Vercel 无法构建/运行它。后端已经在 Render 上跑，Vercel 这个 `study-d2f8` 项目是多余的：

- 建议直接在 Vercel 删除 `study-d2f8` 项目（或断开它与本仓库的连接），否则每个 PR 都会挂一个红叉；
- 如果确实想把后端也搬到 Vercel，需要改造成 serverless（`api/index.js` 导出 handler + `vercel.json` 的 `functions`/`rewrites`），并且**必须先解决第 2 条的文件系统持久化问题**（serverless 只读文件系统，`fs.writeFileSync` 会直接报错）。

另外确认：`vercel.json` 位于 `frontend/`，只有 Root Directory = `frontend` 时才生效 —— `study` 项目正是这个配置，所以 `/admin/*` 深链刷新不会 404。**如果你访问的是 `study-d2f8` 的域名，那看到的就是部署失败页，这本身就足以解释“后台无法进入”。**

### 5. 登录态派生方式脆弱（潜在的“进后台又被弹回登录页”）

```js
// frontend/src/contexts/AuthContext.jsx:17-21
const [isAuthenticated, setIsAuthenticated] = useState(!!localStorage.getItem('adminToken'));
useEffect(() => { setIsAuthenticated(!!adminToken); }, [adminToken]);
```

`isAuthenticated` 是靠 effect 慢一拍同步的派生状态，而 `AdminDashboard` 的 effect 里 `if (!isAuthenticated) navigate('/admin')`。子组件 effect 先于父组件 effect 执行，在某些渲染时序下会出现“仪表盘闪一下被踢回登录页”。本地实测暂未稳定复现，但应改成直接派生 `const isAuthenticated = !!adminToken;`，消除时序依赖。

同类问题：token 24h 过期后没有 401/403 拦截，过期后后台各页只会静默失败，表现同样是“后台进不去”。

### 6. 其他确认项（非本次故障主因，但要修）

- 购物车是后端单例内存变量（`let cart = []`），所有访客共享同一个购物车，且重启即清空。
- `ADMIN_USERNAME='A' / ADMIN_PASSWORD='admin123' / JWT_SECRET` 硬编码默认值，线上必须用环境变量覆盖。
- `cors()` 全开放，建议按 Vercel 域名白名单。
- 后端无 `/api/health` 保活，冷启动无法缓解（可用 cron 定时探活）。

### 7. 需要你确认的两件事

1. 你访问的生产域名属于 `study` 还是 `study-d2f8` 项目；
2. `study` 项目是否配置了 `VITE_API_URL`（没配就走 `config.js` 里的 Render 兜底地址，目前该地址可用）。

---

## 二、修复方案（按优先级）

| 优先级 | 事项 | 结果 |
| --- | --- | --- |
| P0 | 全局 axios 实例：`baseURL` + `timeout: 20000` + 401/403 拦截跳登录 | 请求不再无限挂起 |
| P0 | 首页/列表/后台增加 loading + 错误提示 + 重试按钮 | 白屏变成可理解的状态 |
| P0 | `isAuthenticated` 直接派生自 token；`AdminLogin` 登录中禁用并显示“后端冷启动中，最长 60s” | 后台可稳定进入 |
| P0 | 删除 / 断开 Vercel 上 Root Directory=`backend` 的 `study-d2f8` 项目 | 消除失败部署与错误域名 |
| P1 | 上传接口返回绝对 URL（`${req.protocol}://${req.get('host')}/uploads/...`，配合 `app.set('trust proxy', 1)`） | 图片可显示 |
| P1 | 数据落地换 Postgres/Supabase，图片换对象存储（S3/R2/Cloudinary） | 后台改动不再丢失 |
| P1 | 后端环境变量化：`ADMIN_USERNAME` / `ADMIN_PASSWORD` / `JWT_SECRET`；CORS 白名单 | 安全 |
| P2 | 购物车改为按 session/localStorage 隔离 | 多用户正确 |
| P2 | `/api/health` + 外部 cron 保活；前端加 ErrorBoundary | 冷启动/崩溃兜底 |

---

## 三、本地 Agent 实施：Dispatch 与协作规范

### 3.1 角色划分（一个 orchestrator + 若干 worker）

| Agent | 职责边界 | 只允许改动 |
| --- | --- | --- |
| `orchestrator` | 拆任务、分发、审阅、合并顺序、最终验收 | 不写业务代码 |
| `agent-fe-net` | 前端网络层与错误态 | `frontend/src/config.js`、`frontend/src/api/**`、各页面的 loading/error 分支 |
| `agent-fe-auth` | 后台登录态与路由守卫 | `frontend/src/contexts/AuthContext.jsx`、`frontend/src/App.jsx`、`frontend/src/pages/admin/**` |
| `agent-be-api` | 后端接口、上传、鉴权、CORS | `backend/server.js`、`backend/src/**` |
| `agent-infra` | Vercel / Render 配置、环境变量、保活、blueprint | `vercel.json`、`.env.example`、`README.md`、CI 配置 |
| `agent-qa` | 端到端验证与回归 | `e2e/**`、测试脚本；不改产品代码 |

**硬规则：一个文件同一时间只能有一个 owner。** 跨边界的改动必须回到 orchestrator 重新分派，不允许 worker 自行越界。

### 3.2 任务卡（Task Card）格式

每个派发任务必须是一张自包含的卡片，worker 不需要读上下文即可开工：

```yaml
id: FE-NET-01
owner: agent-fe-net
goal: 所有请求走统一 axios 实例，20s 超时，失败可重试
files_allowed:
  - frontend/src/api/client.js        # 新增
  - frontend/src/config.js
  - frontend/src/pages/Home.jsx
files_forbidden:
  - backend/**
acceptance:
  - 断开后端时首页显示错误提示与“重试”按钮，而非空白
  - npm run lint 与 npm run build 通过
  - 请求 20s 未响应时抛错并被 UI 捕获
depends_on: []
branch: devin/fe-net-01-axios-client
est: 1 session
```

### 3.3 依赖与并行度

```
INFRA-01 (确认 Vercel Root Dir / 环境变量)  ──┐
FE-NET-01 (axios 实例 + 错误态)  ─────────────┼─→ QA-01 (端到端冒烟)
FE-AUTH-01 (登录态派生 + 路由守卫 + 401 拦截) ┤
BE-API-01 (上传绝对 URL + 环境变量 + CORS)  ──┘
BE-DATA-01 (持久化改造) → 依赖 BE-API-01，单独一轮
```

P0 的四张卡可完全并行（文件不重叠）；`BE-DATA-01` 涉及数据模型，必须串行且单独 PR。

### 3.4 分支与 PR 规范

- 分支：`devin/<task-id>-<slug>`，一张卡一条分支一个 PR，**禁止一个 PR 混多张卡**。
- PR 标题：`fix(scope): 简述 [TASK-ID]`。
- PR 描述必须含：症状 → 根因 → 改动要点 → 验证步骤（可复制的命令）→ 风险与回滚。
- 合并顺序由 orchestrator 决定；后端接口契约变更的 PR 先合，前端跟进。
- 冲突处理：import 顺序、格式化类冲突 worker 自行解决；语义冲突上报 orchestrator。

### 3.5 交接协议（worker → orchestrator）

每张卡完成时回报固定五段，不要长篇叙述：

1. **Status**：done / blocked / partial
2. **PR**：链接
3. **Evidence**：命令输出、截图或录屏路径
4. **Deviation**：与任务卡不一致的地方及原因
5. **Follow-up**：发现但不在本卡范围内的问题（转成新卡，不要顺手改）

### 3.6 本地验证基线（每张卡合并前必须跑）

```bash
# 后端
cd backend && npm ci && PORT=5001 node server.js
curl -s localhost:5001/api/health
curl -s -X POST localhost:5001/api/admin/login \
  -H 'Content-Type: application/json' -d '{"username":"A","password":"admin123"}'

# 前端（指向本地后端，避免被 Render 冷启动干扰）
cd frontend && npm ci && npm run lint
VITE_API_URL=http://localhost:5001 npm run build && npx vite preview --port 4173

# 关键回归路径
# /            首页分类 + 精选商品有内容
# /products    过滤 / 排序 / 搜索
# /products/:id 详情 + 加入购物车
# /cart        改数量 / 删除
# /admin       登录 → /admin/dashboard 不回弹
# /admin/products  新增 / 编辑 / 上传图片 / 删除
# 直接刷新 /admin/dashboard 不 404（验证 SPA rewrite）
# 故意关停后端，确认所有页面显示错误提示而非白屏
```

### 3.7 上线前 checklist（orchestrator 负责）

- [ ] Vercel 仅保留 Root Directory=`frontend` 的 `study` 项目，`VITE_API_URL` 已配置且指向 Render
- [ ] Render 上 `JWT_SECRET` / `ADMIN_USERNAME` / `ADMIN_PASSWORD` 已设为强值
- [ ] 后端 CORS 白名单包含 Vercel 生产域名与 preview 域名
- [ ] 冷启动路径：清缓存首访 60s 内不出现白屏
- [ ] 后台改动在实例重启后仍存在（持久化改造完成后验证）
- [ ] 上传图片在生产域名下可正常显示

### 3.8 禁止事项

- 不擅自升级依赖大版本、不重构无关模块。
- 不为“让页面不报错”而 catch 后静默吞掉错误。
- 不把密钥、token 写进仓库；`.env` 永不提交。
- 不在多张卡之间共享未合并的分支。
