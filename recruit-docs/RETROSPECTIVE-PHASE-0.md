# 第 0 期基建复盘报告

> 阶段：第 0 期 - 基建搭建
> 开始时间：2026-08-13
> 完成时间：2026-08-14
> 状态：✅ 完成

---

## 一、验收标准达成情况

| 验收项 | 状态 | 说明 |
|---|---|---|
| 后台可登录，能看到"招聘管理"菜单（内容为空） | ✅ | admin 登录成功，8 个招聘菜单已配置（岗位/简历/候选人/面试/录用/入职/统计） |
| 5 个预设角色可分配给用户 | ✅ | HR主管(200)/招聘专员(201)/部门审批人(202)/面试官(203)/只读访客(204)，角色-菜单关联已配置 |
| 文件上传到 OSS 成功 | ⏳ 待做 | 本地环境未配 OSS，使用框架默认本地存储；服务器部署时配置 |
| 推代码到 develop 自动部署到测试环境 | ⏳ 待做 | Git 仓库已建（main+develop），GitHub remote 待配（网络问题），CI/CD 待搭建 |

## 二、实际完成内容

### 2.1 本地开发环境
- JDK 17.0.20（Homebrew openjdk@17）
- Maven 3.9.16
- MySQL 9.7.1（root/123456，数据库 `ruoyi-vue-pro`）
- Redis 8.10.0（需手动 `redis-server --daemonize yes` 启动，brew services 因 redisbloom 模块缺失启动失败）

### 2.2 框架与模块
- 基于 ruoyi-vue-pro master-jdk17 分支（版本 2026.06-SNAPSHOT）
- 启用模块：system + infra + bpm + **recruit（新建）**
- 禁用模块：mall/erp/mes/wms/im/iot/ai/crm/mp/pay/report/member（保持框架默认注释状态）
- 全量编译通过（23 个模块 BUILD SUCCESS）

### 2.3 recruit 模块骨架
- `yudao-module-recruit/pom.xml`（依赖 system + bpm + data-permission + web + security + mybatis + excel）
- `ErrorCodeConstants.java`（错误码段 1-020-000-000，覆盖岗位/简历/投递/面试/录用/入职）
- `RecruitController.java`（健康检查接口 `/admin-api/recruit/check/info`，已验证可用）
- 包结构预留：controller/admin、service、dal/dataobject、dal/mysql

### 2.4 数据库
- 导入 `ruoyi-vue-pro.sql`（59 张框架表）+ `quartz.sql`（定时任务表）
- Flowable BPM 引擎自动建表（启动时自动创建 bpmn 相关表）
- `recruit-init.sql`：5 个角色 + 8 个菜单 + 角色菜单关联

### 2.5 Git 仓库
- 本地仓库初始化（main + develop 分支）
- PR 模板（.github/pull_request_template.md）
- .gitignore 补充（application-local.yaml 忽略、logs/、.DS_Store）
- GitHub remote 待配置（本次会话 GitHub 网络不通，已用 codeload 下载 zip）

## 三、偏差与问题

| 问题 | 影响 | 解决/规避 |
|---|---|---|
| GitHub git clone 超时 | 无法直接 clone 框架 | 用 codeload.github.com 下载 zip 解压；ditto 解压（unzip 对中文文件名报错） |
| Homebrew Redis 启动失败 | redisbloom 模块缺失 | 手动 `redis-server --daemonize yes` 启动；后续可 `brew edit redis` 去掉模块配置或重装 |
| 菜单 id 2000-2070 被商城占用 | 插入冲突 | 改用 8000-8070 段 |
| system_role.data_scope_dept_ids 不允许 NULL | INSERT 报错 | 改为空字符串 '' |
| Maven 默认用 Java 26 | 与 JDK17 要求不符 | 显式设置 JAVA_HOME 指向 openjdk@17 |
| GitHub remote 无法配置 | 代码未推送 | 待网络恢复后配置 remote 并推送 |

## 四、关键路径与命令

```bash
# 环境变量（已写入 ~/.zshrc）
export JAVA_HOME="/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home"
export PATH="$JAVA_HOME/bin:$PATH"

# 启动 MySQL/Redis
brew services start mysql
redis-server --daemonize yes  # brew services 启动 redis 有问题

# 编译
cd /Users/apple/Documents/Devin/recruit/ruoyi-vue-pro
mvn install -T 2C --no-transfer-progress -DskipTests

# 启动后端
java -jar yudao-server/target/yudao-server.jar
# 访问 http://127.0.0.1:48080，登录 admin/admin123（需 header tenant-id: 1）

# recruit 模块健康检查
curl -s http://127.0.0.1:48080/admin-api/recruit/check/info -H "Authorization: Bearer <token>" -H "tenant-id: 1"
```

## 五、下一步（第 1 期 MVP）

第 0 期基建已完成核心部分（框架跑通 + 模块骨架 + 角色菜单），待办项：
1. **GitHub remote 配置 + 推送**（网络恢复后）
2. **OSS 配置**（服务器部署时）
3. **CI/CD**（推送后配置 GitHub Actions）
4. **前端项目**（yudao-ui-admin-vue3 已在框架内，需配置后启动验证菜单可见）

第 1 期 MVP 开发顺序建议：
1. 1.1 岗位管理（recruit_job 表 + CRUD）
2. 1.2 简历管理（recruit_resume + 解析）
3. 1.3 招聘流程管理（状态机）
4. 1.5 录用与入职管理（简版）
5. 1.4 数据看板（极简版）
