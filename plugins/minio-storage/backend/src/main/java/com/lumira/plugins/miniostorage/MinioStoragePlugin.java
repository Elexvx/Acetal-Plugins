package com.lumira.plugins.miniostorage;

import com.lumira.platform.common.AuditPort;
import com.lumira.platform.common.BlobStorageRoutingPort;
import com.lumira.platform.common.SecretStorePort;
import com.lumira.platform.modules.PlatformModule;
import com.lumira.plugin.sdk.PluginEntry;
import com.lumira.plugin.sdk.storage.ObjectStoragePluginService;
import java.util.List;
import org.pf4j.PluginWrapper;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.simple.JdbcClient;

/** MinIO 私有化对象存储热插拔插件入口。 Hot-swappable MinIO object storage plugin entry. */
public final class MinioStoragePlugin extends PluginEntry {
    public MinioStoragePlugin(PluginWrapper wrapper) {
        super(wrapper);
    }

    @Override
    public Class<?> configuration() {
        return MinioStorageConfiguration.class;
    }

    @Configuration(proxyBeanMethods = false)
    @ComponentScan("com.lumira.plugins.miniostorage")
    public static class MinioStorageConfiguration {
        @Bean(destroyMethod = "close")
        ObjectStoragePluginService minioStorageService(
                JdbcClient jdbc,
                SecretStorePort secrets,
                BlobStorageRoutingPort routing,
                AuditPort audit) {
            return new ObjectStoragePluginService(
                    new ObjectStoragePluginService.Descriptor(
                            "minio-storage",
                            "minio",
                            "MinIO 对象存储",
                            "plugin_minio_storage_settings",
                            "us-east-1",
                            true),
                    jdbc,
                    secrets,
                    routing,
                    audit);
        }

        @Bean
        PlatformModule minioStorageModule() {
            return new PlatformModule(
                    "minio-storage", "MinIO 对象存储", "1.0.0", List.of("platform", "files"));
        }
    }
}
