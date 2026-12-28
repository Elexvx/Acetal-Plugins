package com.lumira.plugins.aliyunoss;

import com.lumira.platform.modules.ModuleEndpoint;
import com.lumira.plugin.sdk.storage.ObjectStorageAdminController;
import com.lumira.plugin.sdk.storage.ObjectStoragePluginService;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 阿里云 OSS 管理配置控制器。 Admin settings controller for Aliyun OSS. */
@ModuleEndpoint("aliyun-oss")
@RestController
@RequestMapping("/api/plugins/aliyun-oss")
public final class AliyunOssAdminController extends ObjectStorageAdminController {
    public AliyunOssAdminController(ObjectStoragePluginService service) {
        super(service);
    }
}
