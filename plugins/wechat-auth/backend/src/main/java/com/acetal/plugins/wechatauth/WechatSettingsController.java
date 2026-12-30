package com.acetal.plugins.wechatauth;

import com.acetal.platform.common.AdministrationPort;
import com.acetal.platform.common.BoundedBody;
import com.acetal.platform.common.PlatformOperation;
import com.acetal.platform.settings.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@com.acetal.platform.modules.ModuleEndpoint("wechat-auth")
@RequestMapping("/api/platform/settings/wechat")
public class WechatSettingsController {
    private final WechatSettingsService service;
    private final AdministrationPort guard;

    public WechatSettingsController(WechatSettingsService service, AdministrationPort guard) {
        this.service = service;
        this.guard = guard;
    }

    @GetMapping
    public WechatConfigurationReader.View read(Authentication actor) {
        guard.requireGlobal(actor.getName(), "platform:security:wechat-access");
        return service.read();
    }

    @PutMapping
    public WechatConfigurationReader.View save(
            @BoundedBody(maxBytes = 16384, errorCode = "invalidWechatSettings") @RequestBody
                    WechatSettingsService.Input input,
            Authentication actor) {
        return service.save(actor.getName(), input);
    }
}
