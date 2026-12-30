package com.acetal.platform.ai;

import com.acetal.plugin.sdk.PluginEntry;
import org.pf4j.PluginWrapper;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.transaction.annotation.EnableTransactionManagement;

public final class AcetalPlugin extends PluginEntry {
    public AcetalPlugin(PluginWrapper wrapper) {
        super(wrapper);
    }

    @Override
    public Class<?> configuration() {
        return Configuration.class;
    }

    @org.springframework.context.annotation.Configuration(proxyBeanMethods = false)
    @ComponentScan("com.acetal.platform.ai")
    @EnableTransactionManagement(proxyTargetClass = true)
    public static class Configuration {
        @org.springframework.context.annotation.Bean
        Object pendingActionCleanup(
                PendingAiActionStore actions, com.acetal.plugin.sdk.PluginResources resources) {
            resources.schedule(
                    "pending-actions-cleanup",
                    java.time.Duration.ofMinutes(1),
                    actions::cleanupExpired);
            return new Object();
        }
    }
}
