package com.acetal.plugins.eventconsole;

import com.acetal.plugin.sdk.PluginEntry;
import org.pf4j.PluginWrapper;
import org.springframework.context.annotation.*;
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
    @ComponentScan(
            basePackages = "com.acetal.plugins.eventconsole",
            useDefaultFilters = false,
            includeFilters =
                    @ComponentScan.Filter(
                            type = FilterType.ASSIGNABLE_TYPE,
                            classes = {
                                PlatformEventOutboxController.class,
                                PlatformEventOutboxQuery.class,
                                PlatformEventTraceQuery.class,
                                PlatformEventOutboxAdminService.class,
                                PlatformEventReplayApprovalRepository.class
                            }))
    @EnableTransactionManagement(proxyTargetClass = true)
    public static class Configuration {}
}
