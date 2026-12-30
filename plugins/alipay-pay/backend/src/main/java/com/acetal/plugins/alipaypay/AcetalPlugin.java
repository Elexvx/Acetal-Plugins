package com.acetal.plugins.alipaypay;

import com.acetal.plugin.sdk.PluginEntry;
import org.pf4j.PluginWrapper;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.Configuration;

public final class AcetalPlugin extends PluginEntry {
    public AcetalPlugin(PluginWrapper wrapper) {
        super(wrapper);
    }

    @Override
    public Class<?> configuration() {
        return AlipayConfiguration.class;
    }

    @Configuration(proxyBeanMethods = false)
    @ComponentScan("com.acetal.plugins.alipaypay")
    public static class AlipayConfiguration {}
}
