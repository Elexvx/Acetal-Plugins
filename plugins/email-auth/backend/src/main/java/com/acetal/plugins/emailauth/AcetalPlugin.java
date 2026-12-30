package com.acetal.plugins.emailauth;

import com.acetal.plugin.sdk.PluginEntry;
import org.pf4j.PluginWrapper;
import org.springframework.context.annotation.ComponentScan;

public final class AcetalPlugin extends PluginEntry {
    public AcetalPlugin(PluginWrapper wrapper) {
        super(wrapper);
    }

    @Override
    public Class<?> configuration() {
        return Configuration.class;
    }

    @org.springframework.context.annotation.Configuration(proxyBeanMethods = false)
    @ComponentScan("com.acetal.plugins.emailauth")
    public static class Configuration {}
}
