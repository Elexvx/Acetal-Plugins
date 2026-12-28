package com.lumira.plugins.tencentcos;

import com.lumira.platform.modules.ModuleEndpoint;
import com.lumira.plugin.sdk.storage.ObjectStorageAdminController;
import com.lumira.plugin.sdk.storage.ObjectStoragePluginService;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 腾讯云 COS 管理配置控制器。 Admin settings controller for Tencent Cloud COS. */
@ModuleEndpoint("tencent-cos")
@RestController
@RequestMapping("/api/plugins/tencent-cos")
public final class TencentCosAdminController extends ObjectStorageAdminController {
    public TencentCosAdminController(ObjectStoragePluginService service) {
        super(service);
    }
}
