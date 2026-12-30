package com.acetal.plugins.awss3;

import com.acetal.platform.common.AuditPort;
import com.acetal.platform.common.BlobStorageRoutingPort;
import com.acetal.platform.common.SecretStorePort;
import com.acetal.platform.modules.PlatformModule;
import com.acetal.plugin.sdk.PluginEntry;
import com.acetal.plugin.sdk.storage.ObjectStoragePluginService;
import java.util.List;
import org.pf4j.PluginWrapper;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.simple.JdbcClient;

/** AWS S3 对象存储热插拔插件入口。 Hot-swappable AWS S3 storage plugin entry. */
public final class AwsS3Plugin extends PluginEntry {
    public AwsS3Plugin(PluginWrapper wrapper) {
        super(wrapper);
    }

    @Override
    public Class<?> configuration() {
        return AwsS3Configuration.class;
    }

    @Configuration(proxyBeanMethods = false)
    @ComponentScan("com.acetal.plugins.awss3")
    public static class AwsS3Configuration {
        @Bean(destroyMethod = "close")
        ObjectStoragePluginService awsS3StorageService(
                JdbcClient jdbc,
                SecretStorePort secrets,
                BlobStorageRoutingPort routing,
                AuditPort audit) {
            return new ObjectStoragePluginService(
                    new ObjectStoragePluginService.Descriptor(
                            "aws-s3",
                            "aws-s3",
                            "AWS S3 存储",
                            "plugin_aws_s3_settings",
                            "us-east-1",
                            false),
                    jdbc,
                    secrets,
                    routing,
                    audit);
        }

        @Bean
        PlatformModule awsS3Module() {
            return new PlatformModule(
                    "aws-s3", "AWS S3 存储", "1.0.0", List.of("platform", "files"));
        }
    }
}
