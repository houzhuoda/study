# Wayfair Clone 项目硬记忆

## 项目基本信息
- **项目路径**：/Users/apple/wayfair-clone
- **GitHub 仓库**：https://github.com/houzhuoda/study
- **服务器**：阿里云 ECS 8.130.156.139（root / Studyteam1201@）
- **前端访问**：http://8.130.156.139/ 或 https://8.130.156.139/（自签证书）
- **后台访问**：http://8.130.156.139/admin（用户名: A，密码: admin123）
- **后端 API**：http://8.130.156.139/api/
- **技术栈**：React + Vite + Node.js + Express + nginx + systemd
- **数据存储**：JSON 文件（待迁移 PostgreSQL）

## 部署架构
```
浏览器 → nginx (80→301→443) → {
  /api/*     → Node.js (127.0.0.1:5001, systemd: wayfair-backend)
  /uploads/* → Node.js (127.0.0.1:5001)
  /*         → /opt/wayfair-clone/dist (前端静态文件)
}
```

## 服务器关键路径
- 后端代码：/opt/wayfair-clone/backend/
- 前端静态：/opt/wayfair-clone/dist/
- 数据文件：/opt/wayfair-clone/backend/data/
- 上传图片：/opt/wayfair-clone/backend/public/uploads/
- nginx 配置：/etc/nginx/sites-available/wayfair
- systemd 服务：/etc/systemd/system/wayfair-backend.service

## 环境变量（systemd）
- PORT=5001
- JWT_SECRET=wayfair-prod-secret-2026-x7k9
- ADMIN_USERNAME=A
- ADMIN_PASSWORD=admin123
- CORS_ORIGINS=https://study-brown-kappa.vercel.app,https://study-0m1p.onrender.com,http://localhost:5173

## 基线文档
- 功能缺口：docs/01-FUNCTIONAL-ROADMAP.md
- 云端服务缺口：docs/02-INFRASTRUCTURE-ROADMAP.md

## 阶段复盘机制（硬规则）

**每完成一个阶段，必须执行以下复盘流程：**

1. **更新基线文档**：
   - 在 docs/01-FUNCTIONAL-ROADMAP.md 中勾选已完成项
   - 在 docs/02-INFRASTRUCTURE-ROADMAP.md 中勾选已完成项
   - 记录实际完成时间、偏差、遇到的问题

2. **生成阶段复盘报告**：
   - 创建 docs/RETROSPECTIVE-PHASE-{N}.md
   - 内容：已完成项清单、未完成项及原因、新发现的问题、下一阶段调整建议

3. **更新本硬记忆**：
   - 更新项目基本信息（新增的服务、域名、数据库等）
   - 更新部署架构（如有变化）
   - 更新服务器关键路径
   - 更新环境变量

4. **给出下一步实施计划**：
   - 基于复盘结果，确定下一阶段的具体任务卡
   - 更新优先级（如有新发现的问题需提前）
   - 推送到 GitHub

5. **推送所有更新到 GitHub**

## 当前进度

| 阶段 | 状态 | 完成时间 |
|------|------|---------|
| MVP | ✅ 完成 | 2026-08-08 |
| 第一阶段-功能（P0） | ⏳ 待开始 | - |
| 第一阶段-基础设施（P0） | ⏳ 待开始 | - |
| 第二阶段-功能（P1） | ⏳ 待开始 | - |
| 第二阶段-基础设施（P1） | ⏳ 待开始 | - |
| 第三阶段-功能（P2） | ⏳ 待开始 | - |
| 第三阶段-基础设施（P2） | ⏳ 待开始 | - |

## 下一步行动

**第一阶段应并行启动**：
1. 域名备案（耗时 1-3 周，需立即启动）
2. PostgreSQL 数据库部署
3. 用户注册登录系统开发
4. OSS 对象存储配置
5. 安全加固

## 部署命令参考

```bash
# 本地构建前端
cd frontend && npm run build

# 上传到服务器
tar czf /tmp/frontend-dist.tar.gz dist
scp /tmp/frontend-dist.tar.gz root@8.130.156.139:/opt/wayfair-clone/
ssh root@8.130.156.139 "cd /opt/wayfair-clone && rm -rf dist && tar xzf frontend-dist.tar.gz && rm frontend-dist.tar.gz && systemctl reload nginx"

# 后端部署
ssh root@8.130.156.139 "cd /opt/wayfair-clone && git pull && cd backend && npm install --omit=dev && systemctl restart wayfair-backend"

# GitHub 推送（通过 API）
GITHUB_TOKEN="ghp_xxx" node /tmp/deploy-to-github.js
```
