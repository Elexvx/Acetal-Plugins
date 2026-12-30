package com.acetal.platform.mfa;

import com.acetal.plugin.sdk.PluginEntry;
import org.pf4j.PluginWrapper;
import org.springframework.context.annotation.ComponentScan;

public final class AcetalPlugin extends PluginEntry {
    public AcetalPlugin(PluginWrapper wrapper) {
        super(wrapper);
    }

    public Class<?> configuration() {
        return MfaConfiguration.class;
    }

    @org.springframework.context.annotation.Configuration(proxyBeanMethods = false)
    @ComponentScan("com.acetal.platform.mfa")
    public static class MfaConfiguration {}
}
