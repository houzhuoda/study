-- ============================================================
-- 招聘系统初始化数据：预设角色 + 菜单骨架
-- 第 0 期基建，执行于 ruoyi-vue-pro 数据库
-- 菜单 id 段：8000-8099（避开框架内置 0-6734）
-- 角色 id 段：200-204（避开框架内置 0-155）
-- ============================================================

-- ------------------------------------------------------------
-- 一、预设招聘角色
-- ------------------------------------------------------------
INSERT INTO system_role (id, name, code, sort, data_scope, data_scope_dept_ids, status, type, remark, creator, create_time, updater, update_time, deleted, tenant_id)
VALUES
  (200, 'HR主管', 'hr_manager', 10, 1, '', 0, 2, '招聘系统-HR主管，可管理所有招聘数据、审批录用', 'admin', NOW(), 'admin', NOW(), 0, 1),
  (201, '招聘专员', 'hr_staff', 11, 1, '', 0, 2, '招聘系统-招聘专员，负责岗位发布、简历筛选、面试安排', 'admin', NOW(), 'admin', NOW(), 0, 1),
  (202, '部门审批人', 'dept_approver', 12, 1, '', 0, 2, '招聘系统-部门审批人，审批岗位需求与录用', 'admin', NOW(), 'admin', NOW(), 0, 1),
  (203, '面试官', 'interviewer', 13, 1, '', 0, 2, '招聘系统-面试官，填写面试反馈', 'admin', NOW(), 'admin', NOW(), 0, 1),
  (204, '只读访客', 'recruit_viewer', 14, 1, '', 0, 2, '招聘系统-只读访客，仅可查看招聘数据', 'admin', NOW(), 'admin', NOW(), 0, 1);

-- ------------------------------------------------------------
-- 二、招聘管理菜单（一级菜单 id=8000，二级从 8010 开始）
-- ------------------------------------------------------------
-- 一级菜单：招聘管理
INSERT INTO system_menu (id, name, permission, type, sort, parent_id, path, icon, component, component_name, status, visible, keep_alive, always_show, creator, create_time, updater, update_time, deleted)
VALUES (8000, '招聘管理', '', 1, 50, 0, '/recruit', 'ep:briefcase', NULL, NULL, 0, 1, 1, 1, 'admin', NOW(), 'admin', NOW(), 0);

-- 二级菜单：岗位管理
INSERT INTO system_menu (id, name, permission, type, sort, parent_id, path, icon, component, component_name, status, visible, keep_alive, always_show, creator, create_time, updater, update_time, deleted)
VALUES (8010, '岗位管理', '', 2, 1, 8000, 'job', 'ep:position', 'recruit/job/index', 'RecruitJob', 0, 1, 1, 1, 'admin', NOW(), 'admin', NOW(), 0);

-- 二级菜单：简历管理
INSERT INTO system_menu (id, name, permission, type, sort, parent_id, path, icon, component, component_name, status, visible, keep_alive, always_show, creator, create_time, updater, update_time, deleted)
VALUES (8020, '简历管理', '', 2, 2, 8000, 'resume', 'ep:document', 'recruit/resume/index', 'RecruitResume', 0, 1, 1, 1, 'admin', NOW(), 'admin', NOW(), 0);

-- 二级菜单：候选人管道
INSERT INTO system_menu (id, name, permission, type, sort, parent_id, path, icon, component, component_name, status, visible, keep_alive, always_show, creator, create_time, updater, update_time, deleted)
VALUES (8030, '候选人管道', '', 2, 3, 8000, 'candidate', 'ep:user', 'recruit/candidate/index', 'RecruitCandidate', 0, 1, 1, 1, 'admin', NOW(), 'admin', NOW(), 0);

-- 二级菜单：面试管理
INSERT INTO system_menu (id, name, permission, type, sort, parent_id, path, icon, component, component_name, status, visible, keep_alive, always_show, creator, create_time, updater, update_time, deleted)
VALUES (8040, '面试管理', '', 2, 4, 8000, 'interview', 'ep:chat-line-round', 'recruit/interview/index', 'RecruitInterview', 0, 1, 1, 1, 'admin', NOW(), 'admin', NOW(), 0);

-- 二级菜单：录用管理
INSERT INTO system_menu (id, name, permission, type, sort, parent_id, path, icon, component, component_name, status, visible, keep_alive, always_show, creator, create_time, updater, update_time, deleted)
VALUES (8050, '录用管理', '', 2, 5, 8000, 'offer', 'ep:document-checked', 'recruit/offer/index', 'RecruitOffer', 0, 1, 1, 1, 'admin', NOW(), 'admin', NOW(), 0);

-- 二级菜单：入职管理
INSERT INTO system_menu (id, name, permission, type, sort, parent_id, path, icon, component, component_name, status, visible, keep_alive, always_show, creator, create_time, updater, update_time, deleted)
VALUES (8060, '入职管理', '', 2, 6, 8000, 'onboard', 'ep:circle-check', 'recruit/onboard/index', 'RecruitOnboard', 0, 1, 1, 1, 'admin', NOW(), 'admin', NOW(), 0);

-- 二级菜单：数据统计
INSERT INTO system_menu (id, name, permission, type, sort, parent_id, path, icon, component, component_name, status, visible, keep_alive, always_show, creator, create_time, updater, update_time, deleted)
VALUES (8070, '数据统计', '', 2, 7, 8000, 'statistics', 'ep:data-analysis', 'recruit/statistics/index', 'RecruitStatistics', 0, 1, 1, 1, 'admin', NOW(), 'admin', NOW(), 0);

-- ------------------------------------------------------------
-- 三、角色-菜单关联（super_admin 自动拥有所有权限，无需配置）
-- ------------------------------------------------------------
-- HR主管(200) 拥有所有招聘菜单
INSERT INTO system_role_menu (role_id, menu_id, deleted)
SELECT 200, id, 0 FROM system_menu WHERE id BETWEEN 8000 AND 8070;

-- 招聘专员(201) 拥有岗位/简历/候选人/面试菜单（不含录用/入职/统计）
INSERT INTO system_role_menu (role_id, menu_id, deleted) VALUES
  (201, 8000, 0), (201, 8010, 0), (201, 8020, 0), (201, 8030, 0), (201, 8040, 0);

-- 部门审批人(202) 拥有候选人管道 + 录用管理（用于审批）
INSERT INTO system_role_menu (role_id, menu_id, deleted) VALUES
  (202, 8000, 0), (202, 8030, 0), (202, 8050, 0);

-- 面试官(203) 拥有面试管理
INSERT INTO system_role_menu (role_id, menu_id, deleted) VALUES
  (203, 8000, 0), (203, 8040, 0);

-- 只读访客(204) 拥有所有招聘菜单的查看权限
INSERT INTO system_role_menu (role_id, menu_id, deleted)
SELECT 204, id, 0 FROM system_menu WHERE id BETWEEN 8000 AND 8070;
