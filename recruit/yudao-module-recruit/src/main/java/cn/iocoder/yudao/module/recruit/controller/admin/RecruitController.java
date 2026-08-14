package cn.iocoder.yudao.module.recruit.controller.admin;

import cn.iocoder.yudao.framework.common.pojo.CommonResult;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.Map;

import static cn.iocoder.yudao.framework.common.pojo.CommonResult.success;

/**
 * 招聘模块 - 健康检查 / 模块信息接口
 * <p>
 * 第 0 期基建阶段占位，后续各业务子模块（岗位/简历/面试/录用/入职）会拆分到独立的 Controller。
 */
@RestController
@RequestMapping("/recruit/check")
public class RecruitController {

    @GetMapping("/info")
    public CommonResult<Map<String, Object>> info() {
        Map<String, Object> info = new HashMap<>();
        info.put("module", "yudao-module-recruit");
        info.put("status", "skeleton-ready");
        info.put("phase", "0-infrastructure");
        return success(info);
    }

}
