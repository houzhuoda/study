# Wayfair Clone - 云端服务缺口基线实施文档

> 文档版本：v1.0  
> 生成时间：2026-08-08  
> 基线状态：单机部署阿里云 ECS，nginx 反向代理，systemd 管理进程，JSON 文件存储  
> 目标：构建稳定、安全、可扩展的生产级云基础设施

---

## 当前基础设施（基线）

| 组件 | 现状 | 风险等级 |
|------|------|---------|
| 服务器 | 阿里云 ECS 单台 (8.130.156.139) | 🔴 单点故障 |
| 操作系统 | Ubuntu 26.04 | ✅ |
| Web 服务器 | nginx 1.28 (80→301→443) | ✅ |
| 应用服务 | Node.js 20 + systemd | ✅ |
| HTTPS | 自签证书 | 🟡 浏览器警告 |
| 域名 | 无，用 IP 访问 | 🔴 无法商业运营 |
| 数据库 | 无，JSON 文件 | 🔴 并发丢数据 |
| 图片存储 | 本地磁盘 | 🔴 服务器挂则图片丢 |
| 备份 | 无 | 🔴 数据全丢风险 |
| 监控 | 无 | 🟡 故障无感知 |
| CI/CD | 手动 scp | 🟡 易出错 |
| 安全 | root 运行、密钥硬编码 | 🔴 高危 |

---

## 第一阶段：基础设施加固（P0）

> 目标：数据安全、HTTPS 正式证书、基础备份  
> 预计工作量：1-2 周

### 1.1 域名与备案

**优先级**：P0-INFRA-1  
**依赖**：无  
**预计耗时**：1-3 周（备案审核）

**任务清单**：
- [ ] 购买域名（阿里云万网）
- [ ] 提交 ICP 备案（个人/企业）
- [ ] 备案通过后配置 DNS 解析到 ECS
- [ ] 配置域名 nginx server_name

**验收标准**：
- 域名可解析到服务器 IP
- ICP 备案号已挂载到网站底部

---

### 1.2 正式 SSL 证书

**优先级**：P0-INFRA-2  
**依赖**：1.1 域名  
**预计耗时**：1 天

**任务清单**：
- [ ] 申请阿里云免费 SSL 证书（或 Let's Encrypt）
- [ ] 下载证书部署到 nginx
- [ ] 配置 nginx 使用正式证书
- [ ] 配置 HTTP 强制跳转 HTTPS
- [ ] 配置 HSTS header
- [ ] 移除自签证书

**验收标准**：
- 浏览器无证书警告
- SSL Labs 评级 A 以上
- HTTP 自动跳转 HTTPS

---

### 1.3 PostgreSQL 数据库

**优先级**：P0-INFRA-3  
**依赖**：无  
**预计耗时**：2-3 天

**方案选择**：
- 方案 A：阿里云 RDS PostgreSQL（推荐，自动备份、高可用）
- 方案 B：ECS 自建 PostgreSQL（成本低，需自己运维）

**任务清单**：
- [ ] 创建 PostgreSQL 实例
- [ ] 配置数据库账号权限
- [ ] 配置安全组（仅允许 ECS 内网访问）
- [ ] 设计并创建数据库 schema
- [ ] 编写数据迁移脚本（JSON → PostgreSQL）
- [ ] 后端代码重构（JSON 文件 → 数据库查询）
- [ ] 添加数据库连接池
- [ ] 配置数据库自动备份

**数据库 Schema 设计**：
```sql
-- 用户表
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(100),
  phone VARCHAR(20),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 商品分类表
CREATE TABLE categories (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  parent_id VARCHAR(50) REFERENCES categories(id),
  created_at TIMESTAMP DEFAULT NOW()
);

-- 商品表
CREATE TABLE products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  category_id VARCHAR(50) REFERENCES categories(id),
  subcategory VARCHAR(50),
  rating DECIMAL(2,1) DEFAULT 0,
  reviews_count INTEGER DEFAULT 0,
  stock INTEGER DEFAULT 0,
  featured BOOLEAN DEFAULT FALSE,
  status VARCHAR(20) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 商品图片表
CREATE TABLE product_images (
  id SERIAL PRIMARY KEY,
  product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
  url VARCHAR(500) NOT NULL,
  sort_order INTEGER DEFAULT 0
);

-- 收货地址表
CREATE TABLE addresses (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  receiver_name VARCHAR(100) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  province VARCHAR(50),
  city VARCHAR(50),
  district VARCHAR(50),
  detail VARCHAR(500),
  is_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 订单表
CREATE TABLE orders (
  id SERIAL PRIMARY KEY,
  order_no VARCHAR(32) UNIQUE NOT NULL,
  user_id INTEGER REFERENCES users(id),
  address_id INTEGER REFERENCES addresses(id),
  total_amount DECIMAL(10,2) NOT NULL,
  status VARCHAR(20) DEFAULT 'pending',
  payment_method VARCHAR(50),
  paid_at TIMESTAMP,
  shipped_at TIMESTAMP,
  tracking_no VARCHAR(100),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 订单明细表
CREATE TABLE order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id),
  product_name VARCHAR(255),
  product_price DECIMAL(10,2),
  quantity INTEGER NOT NULL,
  image_url VARCHAR(500)
);

-- 购物车表
CREATE TABLE cart_items (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id),
  quantity INTEGER DEFAULT 1,
  created_at TIMESTAMP DEFAULT NOW()
);
```

**验收标准**：
- 数据存储在 PostgreSQL
- JSON 文件不再使用
- 数据库有自动备份
- 连接池正常工作

---

### 1.4 对象存储（图片）

**优先级**：P0-INFRA-4  
**依赖**：无  
**预计耗时**：1 天

**任务清单**：
- [ ] 创建阿里云 OSS Bucket
- [ ] 配置 Bucket 权限（公共读）
- [ ] 后端集成 OSS SDK
- [ ] 图片上传改为写入 OSS
- [ ] 配置 OSS 图片访问域名
- [ ] 迁移现有本地图片到 OSS
- [ ] 服务器不再存储图片

**验收标准**：
- 商品图片存储在 OSS
- 图片通过 OSS URL 访问
- 服务器重启图片不丢失
- 上传图片自动写入 OSS

---

### 1.5 自动备份

**优先级**：P0-INFRA-5  
**依赖**：1.3 数据库  
**预计耗时**：半天

**任务清单**：
- [ ] 数据库自动备份（RDS 自带 或 cron + pg_dump）
- [ ] 备份文件上传到 OSS
- [ ] 保留策略（每日备份保留 7 天，每周备份保留 4 周）
- [ ] 备份恢复演练

**验收标准**：
- 每日自动备份数据库
- 备份文件在 OSS 有副本
- 可从备份恢复数据

---

### 1.6 安全加固

**优先级**：P0-INFRA-6  
**依赖**：无  
**预计耗时**：1 天

**任务清单**：
- [ ] 创建非 root 用户运行 Node 服务
- [ ] JWT_SECRET 等密钥移到环境变量管理
- [ ] 添加 rate limiting（登录接口防暴力破解）
- [ ] 添加Helmet（HTTP 安全头）
- [ ] 上传文件类型校验（仅图片）
- [ ] 关闭不必要的端口
- [ ] SSH 密钥登录，禁用密码登录
- [ ] 配置防火墙（ufw）

**验收标准**：
- Node 服务以非 root 用户运行
- 密钥不在代码中硬编码
- 登录接口有 rate limiting
- 上传接口拒绝非图片文件
- SSH 仅密钥登录

---

## 第二阶段：稳定性与自动化（P1）

> 目标：监控告警、CI/CD、环境隔离  
> 预计工作量：1-2 周

### 2.1 监控告警

**优先级**：P1-INFRA-1  
**任务清单**：
- [ ] 阿里云云监控配置（CPU、内存、磁盘、带宽）
- [ ] 应用健康检查监控（/api/health）
- [ ] 告警规则（CPU > 80%、服务宕机、磁盘 > 90%）
- [ ] 告警通知（短信/邮件）
- [ ] 应用日志收集（至少 logrotate + 远程日志）

### 2.2 CI/CD 自动部署

**优先级**：P1-INFRA-2  
**任务清单**：
- [ ] GitHub Actions 构建流程
- [ ] 自动测试（如有测试）
- [ ] 自动构建前端 dist
- [ ] 自动部署到 ECS（SSH + rsync）
- [ ] 部署后健康检查
- [ ] 部署失败回滚

### 2.3 环境隔离

**优先级**：P1-INFRA-3  
**任务清单**：
- [ ] 开发环境（本地）
- [ ] 预发布环境（staging，独立子域名）
- [ ] 生产环境（prod）
- [ ] 环境变量分离管理

### 2.4 CDN 加速

**优先级**：P1-INFRA-4  
**任务清单**：
- [ ] 阿里云 CDN 配置
- [ ] 静态资源（JS/CSS/图片）走 CDN
- [ ] 缓存策略配置
- [ ] 域名 CNAME 到 CDN

### 2.5 日志管理

**优先级**：P1-INFRA-5  
**任务清单**：
- [ ] nginx 日志轮转
- [ ] 应用日志结构化（JSON 格式）
- [ ] 日志收集到阿里云 SLS（可选）
- [ ] 错误日志告警

---

## 第三阶段：可扩展架构（P2）

> 目标：高可用、可扩缩容  
> 预计工作量：2-4 周

### 3.1 Redis 缓存

**优先级**：P2-INFRA-1  
**任务清单**：
- [ ] 部署 Redis（阿里云 Redis 或自建）
- [ ] 商品列表缓存
- [ ] 分类列表缓存
- [ ] Session 存储
- [ ] 购物车存储

### 3.2 负载均衡与多实例

**优先级**：P2-INFRA-2  
**任务清单**：
- [ ] 阿里云 SLB 负载均衡
- [ ] 多台 ECS 实例
- [ ] nginx upstream 配置
- [ ] 健康检查与自动摘除

### 3.3 容器化

**优先级**：P2-INFRA-3  
**任务清单**：
- [ ] 编写 Dockerfile（前端 + 后端）
- [ ] docker-compose 本地开发环境
- [ ] 阿里云容器服务 ACK（可选）
- [ ] 自动扩缩容配置

### 3.4 DDoS 防护与 WAF

**优先级**：P2-INFRA-4  
**任务清单**：
- [ ] 阿里云高防 IP（如需要）
- [ ] Web 应用防火墙（WAF）
- [ ] API 网关限流

### 3.5 消息队列

**优先级**：P2-INFRA-5  
**任务清单**：
- [ ] 部署消息队列（RabbitMQ / 阿里云 MQ）
- [ ] 订单异步处理
- [ ] 邮件/短信发送解耦
- [ ] 日志异步写入

---

## 实施优先级总览

```
第一阶段（P0）- 基础设施加固：
  1.1 域名备案 ────────→ 1.2 正式 SSL 证书
  1.3 PostgreSQL ──────→ 1.5 自动备份
  1.4 OSS 对象存储
  1.6 安全加固
  
  （1.1 需要先启动，因为备案要 1-3 周；
   1.3/1.4/1.6 可并行）

第二阶段（P1）- 稳定性与自动化：
  2.1 监控告警 ┐
  2.2 CI/CD ───┼── 可并行
  2.3 环境隔离 │
  2.4 CDN ────┘
  2.5 日志管理 ── 独立

第三阶段（P2）- 可扩展架构：
  3.1 Redis ────┐
  3.2 负载均衡 ─┤
  3.3 容器化 ───┼── 可并行
  3.4 WAF ──────┘
  3.5 消息队列 ── 最后
```

---

## 成本估算（阿里云）

| 组件 | 方案 | 月费用（估算） |
|------|------|--------------|
| ECS | 2核4G 突发型 | ¥60-100 |
| RDS PostgreSQL | 1核1G 基础版 | ¥70-120 |
| OSS | 50GB + 流量 | ¥10-30 |
| CDN | 100GB 流量 | ¥20-40 |
| SSL 证书 | 免费 | ¥0 |
| 域名 | .com | ¥50/年 |
| Redis | 1G 基础版 | ¥50-80 |
| SLB | 按量 | ¥30-50 |
| **合计（第一阶段）** | | **¥140-250/月** |
| **合计（第二阶段）** | | **¥200-350/月** |
| **合计（第三阶段）** | | **¥400-600/月** |

---

## 验收基线（每阶段完成标准）

### 第一阶段完成标志
- [ ] 正式域名 + HTTPS 无警告
- [ ] 数据存储在 PostgreSQL
- [ ] 图片存储在 OSS
- [ ] 数据库每日自动备份
- [ ] 非 root 运行、密钥安全管理
- [ ] 登录接口有 rate limiting

### 第二阶段完成标志
- [ ] 服务异常有告警通知
- [ ] git push 自动部署
- [ ] 有 staging 环境
- [ ] 静态资源走 CDN
- [ ] 日志可查询

### 第三阶段完成标志
- [ ] 有 Redis 缓存层
- [ ] 多实例 + 负载均衡
- [ ] 容器化部署
- [ ] 有 WAF 防护
- [ ] 异步消息处理
