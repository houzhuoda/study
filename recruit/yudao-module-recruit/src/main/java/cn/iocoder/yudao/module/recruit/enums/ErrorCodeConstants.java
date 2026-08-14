package cn.iocoder.yudao.module.recruit.enums;

import cn.iocoder.yudao.framework.common.exception.ErrorCode;

/**
 * Recruit 错误码枚举类
 * <p>
 * recruit 招聘系统，使用 1-020-000-000 段
 */
public interface ErrorCodeConstants {

    // ========== 岗位管理 1-020-001-000 ==========
    ErrorCode JOB_NOT_EXISTS = new ErrorCode(1_020_001_001, "招聘岗位不存在");
    ErrorCode JOB_NOT_DRAFT = new ErrorCode(1_020_001_002, "招聘岗位不是草稿状态，无法提交审核");
    ErrorCode JOB_NOT_PUBLISHED = new ErrorCode(1_020_001_003, "招聘岗位未发布，无法操作");

    // ========== 简历管理 1-020-002-000 ==========
    ErrorCode RESUME_NOT_EXISTS = new ErrorCode(1_020_002_001, "简历不存在");
    ErrorCode RESUME_FILE_PARSE_FAIL = new ErrorCode(1_020_002_002, "简历文件解析失败");

    // ========== 投递记录 1-020-003-000 ==========
    ErrorCode APPLICATION_NOT_EXISTS = new ErrorCode(1_020_003_001, "投递记录不存在");
    ErrorCode APPLICATION_STAGE_NOT_MATCH = new ErrorCode(1_020_003_002, "投递记录阶段不匹配，无法推进");

    // ========== 面试管理 1-020-004-000 ==========
    ErrorCode INTERVIEW_NOT_EXISTS = new ErrorCode(1_020_004_001, "面试安排不存在");

    // ========== 录用管理 1-020-005-000 ==========
    ErrorCode OFFER_NOT_EXISTS = new ErrorCode(1_020_005_001, "录用记录不存在");
    ErrorCode OFFER_NOT_DRAFT = new ErrorCode(1_020_005_002, "录用记录不是草稿状态，无法提交审批");

    // ========== 入职管理 1-020-006-000 ==========
    ErrorCode ONBOARD_NOT_EXISTS = new ErrorCode(1_020_006_001, "入职记录不存在");
    ErrorCode ONBOARD_NOT_PENDING = new ErrorCode(1_020_006_002, "入职记录不是待入职状态，无法登记入职");
}
