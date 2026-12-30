package com.acetal.plugins.passkeyauth;

import com.acetal.platform.common.PrimaryMethod;
import com.acetal.platform.identity.api.PrimaryMethodProvider;
import com.acetal.platform.settings.PasskeyPolicyReader;
import com.acetal.platform.settings.PasskeySettings;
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
