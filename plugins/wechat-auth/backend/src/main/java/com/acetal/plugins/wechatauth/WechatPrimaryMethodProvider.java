package com.acetal.plugins.wechatauth;

import com.acetal.platform.common.PrimaryMethod;
import com.acetal.platform.identity.api.PrimaryMethodProvider;
import com.acetal.platform.settings.WechatConfigurationReader;
import org.springframework.stereotype.Service;

@Service
public class WechatPrimaryMethodProvider implements PrimaryMethodProvider {
    private final WechatConfigurationReader configurations;

    public WechatPrimaryMethodProvider(WechatConfigurationReader configurations) {
        this.configurations = configurations;
    }

    @Override
    public String id() {
        return "wechat-auth";
    }

    @Override
    public PrimaryMethod method() {
        return PrimaryMethod.WECHAT;
    }

    @Override
    public boolean ready() {
        return configurations.ready();
    }

    @Override
    public String configurationRoute() {
        return "wechat";
    }
}
