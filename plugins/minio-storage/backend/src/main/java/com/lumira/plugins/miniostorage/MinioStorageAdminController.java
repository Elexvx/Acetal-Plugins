package com.lumira.plugins.miniostorage;

import com.lumira.platform.modules.ModuleEndpoint;
import com.lumira.plugin.sdk.storage.ObjectStorageAdminController;
import com.lumira.plugin.sdk.storage.ObjectStoragePluginService;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** MinIO 对象存储管理配置控制器。 Admin settings controller for MinIO storage. */
@ModuleEndpoint("minio-storage")
@RestController
@RequestMapping("/api/plugins/minio-storage")
public final class MinioStorageAdminController extends ObjectStorageAdminController {
    public MinioStorageAdminController(ObjectStoragePluginService service) {
        super(service);
    }
}
