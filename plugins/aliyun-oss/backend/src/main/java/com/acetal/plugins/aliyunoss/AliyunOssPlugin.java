package com.acetal.plugins.aliyunoss;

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

/** 阿里云 OSS 对象存储热插拔插件入口。 Hot-swappable Aliyun OSS storage plugin entry. */
public final class AliyunOssPlugin extends PluginEntry {
    public AliyunOssPlugin(PluginWrapper wrapper) {
        super(wrapper);
    }

    @Override
    public Class<?> configuration() {
        return AliyunOssConfiguration.class;
    }

    @Configuration(proxyBeanMethods = false)
    @ComponentScan("com.acetal.plugins.aliyunoss")
    public static class AliyunOssConfiguration {
        @Bean(destroyMethod = "close")
        ObjectStoragePluginService aliyunOssStorageService(
                JdbcClient jdbc,
                SecretStorePort secrets,
                BlobStorageRoutingPort routing,
                AuditPort audit) {
            return new ObjectStoragePluginService(
                    new ObjectStoragePluginService.Descriptor(
                            "aliyun-oss",
                            "aliyun-oss",
                            "阿里云 OSS 存储",
                            "plugin_aliyun_oss_settings",
                            "cn-hangzhou",
                            false),
                    jdbc,
                    secrets,
                    routing,
                    audit);
        }

        @Bean
        PlatformModule aliyunOssModule() {
            return new PlatformModule(
                    "aliyun-oss", "阿里云 OSS 存储", "1.0.0", List.of("platform", "files"));
        }
    }
}
