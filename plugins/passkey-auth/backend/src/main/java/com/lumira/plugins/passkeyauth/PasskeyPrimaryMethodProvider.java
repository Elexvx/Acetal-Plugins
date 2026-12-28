package com.lumira.plugins.passkeyauth;

import com.lumira.platform.common.PrimaryMethod;
import com.lumira.platform.identity.api.PrimaryMethodProvider;
import com.lumira.platform.settings.PasskeyPolicyReader;
import com.lumira.platform.settings.PasskeySettings;
import org.springframework.stereotype.Service;

@Service
public class PasskeyPrimaryMethodProvider implements PrimaryMethodProvider {
    private final PasskeyPolicyReader policies;

    public PasskeyPrimaryMethodProvider(PasskeyPolicyReader policies) {
        this.policies = policies;
    }

    @Override
    public String id() {
        return "passkey-auth";
    }

    @Override
    public PrimaryMethod method() {
        return PrimaryMethod.PASSKEY;
    }

    @Override
    public boolean ready() {
        PasskeySettings policy = policies.current();
        return Boolean.TRUE.equals(policy.enabled())
                && Boolean.TRUE.equals(policy.passwordlessEnabled());
    }

    @Override
    public String configurationRoute() {
        return "passkey";
    }
}
