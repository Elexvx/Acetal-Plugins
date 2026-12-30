package com.acetal.plugins.awss3;

import com.acetal.platform.modules.ModuleEndpoint;
import com.acetal.plugin.sdk.storage.ObjectStorageAdminController;
import com.acetal.plugin.sdk.storage.ObjectStoragePluginService;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** AWS S3 管理配置控制器。 Admin settings controller for AWS S3. */
@ModuleEndpoint("aws-s3")
@RestController
@RequestMapping("/api/plugins/aws-s3")
public final class AwsS3AdminController extends ObjectStorageAdminController {
    public AwsS3AdminController(ObjectStoragePluginService service) {
        super(service);
    }
}
