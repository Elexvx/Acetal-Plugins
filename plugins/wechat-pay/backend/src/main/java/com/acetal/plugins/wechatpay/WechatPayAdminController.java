package com.acetal.plugins.wechatpay;

import com.acetal.platform.common.PluginExtensionsPort;
import com.acetal.platform.modules.ModuleEndpoint;
import com.acetal.plugin.sdk.common.PaymentChannelAdminController;
import com.acetal.plugin.sdk.common.PaymentCoreAdminPort;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@ModuleEndpoint("wechat-pay")
@RestController
@RequestMapping("/api/plugins/wechat-pay")
public final class WechatPayAdminController extends PaymentChannelAdminController {
    public WechatPayAdminController(PluginExtensionsPort extensions) {
        super(extensions, PaymentCoreAdminPort.Page.WECHAT_SETTINGS);
    }
}
