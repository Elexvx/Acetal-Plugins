package com.lumira.plugins.phoneauth;

import com.lumira.platform.common.PrimaryMethod;
import com.lumira.platform.common.SmsSender;
import com.lumira.platform.identity.api.PrimaryMethodProvider;
import org.springframework.stereotype.Service;

@Service
public class PhonePrimaryMethodProvider implements PrimaryMethodProvider {
    private final SmsSender sms;

    public PhonePrimaryMethodProvider(SmsSender sms) {
        this.sms = sms;
    }

    @Override
    public String id() {
        return "phone-auth";
    }

    @Override
    public PrimaryMethod method() {
        return PrimaryMethod.SMS_OTP;
    }

    @Override
    public boolean ready() {
        return sms != null && sms.ready();
    }

    @Override
    public String configurationRoute() {
        return "sms";
    }
}
