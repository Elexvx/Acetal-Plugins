package com.acetal.plugins.diffuseavatar;

import com.acetal.platform.common.GeneratedAvatarPort;
import com.acetal.plugin.sdk.PluginEntry;
import org.pf4j.PluginWrapper;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

public final class AcetalPlugin extends PluginEntry {
    public AcetalPlugin(PluginWrapper wrapper) {
        super(wrapper);
    }

    @Override
    public Class<?> configuration() {
        return DiffuseAvatarConfiguration.class;
    }

    @Configuration(proxyBeanMethods = false)
    public static class DiffuseAvatarConfiguration {
        @Bean
        GeneratedAvatarPort generatedAvatarPort() {
            return new DiffuseAvatarGenerator();
        }
    }
}
