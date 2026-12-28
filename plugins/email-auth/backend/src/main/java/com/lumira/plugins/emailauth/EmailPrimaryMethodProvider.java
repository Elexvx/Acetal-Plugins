package com.lumira.plugins.emailauth;

import com.lumira.platform.common.MailSender;
import com.lumira.platform.common.PrimaryMethod;
import com.lumira.platform.identity.api.PrimaryMethodProvider;
import org.springframework.stereotype.Service;

@Service
public class EmailPrimaryMethodProvider implements PrimaryMethodProvider {
    private final MailSender mail;

    public EmailPrimaryMethodProvider(MailSender mail) {
        this.mail = mail;
    }

    @Override
    public String id() {
        return "email-auth";
    }

    @Override
    public PrimaryMethod method() {
        return PrimaryMethod.EMAIL_OTP;
    }

    @Override
    public boolean ready() {
        return mail != null && mail.ready();
    }

    @Override
    public String configurationRoute() {
        return "smtp";
    }
}
