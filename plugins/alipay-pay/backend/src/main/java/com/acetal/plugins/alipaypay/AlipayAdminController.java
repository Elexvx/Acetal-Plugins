package com.acetal.plugins.alipaypay;

import com.acetal.platform.common.PluginExtensionsPort;
import com.acetal.platform.modules.ModuleEndpoint;
import com.acetal.plugin.sdk.common.PaymentChannelAdminController;
import com.acetal.plugin.sdk.common.PaymentCoreAdminPort;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@ModuleEndpoint("alipay-pay")
@RestController
@RequestMapping("/api/plugins/alipay-pay")
public final class AlipayAdminController extends PaymentChannelAdminController {
    public AlipayAdminController(PluginExtensionsPort extensions) {
        super(extensions, PaymentCoreAdminPort.Page.ALIPAY_SETTINGS);
    }
}
