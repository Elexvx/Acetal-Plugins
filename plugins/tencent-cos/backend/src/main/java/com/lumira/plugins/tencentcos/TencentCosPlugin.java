package com.lumira.plugins.tencentcos;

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

/** 腾讯云 COS 对象存储热插拔插件入口。 Hot-swappable Tencent Cloud COS storage plugin entry. */
public final class TencentCosPlugin extends PluginEntry {
    public TencentCosPlugin(PluginWrapper wrapper) {
        super(wrapper);
    }

    @Override
    public Class<?> configuration() {
        return TencentCosConfiguration.class;
    }

    @Configuration(proxyBeanMethods = false)
    @ComponentScan("com.lumira.plugins.tencentcos")
    public static class TencentCosConfiguration {
        @Bean(destroyMethod = "close")
        ObjectStoragePluginService tencentCosStorageService(
                JdbcClient jdbc,
                SecretStorePort secrets,
                BlobStorageRoutingPort routing,
                AuditPort audit) {
            return new ObjectStoragePluginService(
                    new ObjectStoragePluginService.Descriptor(
                            "tencent-cos",
                            "tencent-cos",
                            "腾讯云 COS 存储",
                            "plugin_tencent_cos_settings",
                            "ap-guangzhou",
                            false),
                    jdbc,
                    secrets,
                    routing,
                    audit);
        }

        @Bean
        PlatformModule tencentCosModule() {
            return new PlatformModule(
                    "tencent-cos", "腾讯云 COS 存储", "1.0.0", List.of("platform", "files"));
        }
    }
}
