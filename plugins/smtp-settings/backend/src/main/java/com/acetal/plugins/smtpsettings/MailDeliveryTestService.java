package com.acetal.plugins.smtpsettings;

import com.acetal.platform.common.*;
import java.util.UUID;
import org.springframework.stereotype.Service;

/** Authorizes and records the optional administration action before using the raw transport. */
@Service
public class MailDeliveryTestService {
    public record Result(String result) {}

    private final MailTransportProbePort probe;
    private final AdministrationPort guard;
    private final AuditPort audit;

    public MailDeliveryTestService(
            MailTransportProbePort probe, AdministrationPort guard, AuditPort audit) {
        this.probe = probe;
        this.guard = guard;
        this.audit = audit;
    }

    public Result sendLocalTest(String actor) {
        guard.requirePluginOperationGlobal(actor, "platform:smtp:access", "platform:smtp:test");
        var result = probe.sendLocalTest();
        audit.append(actor, "mail.localTest." + result, UUID.randomUUID());
        return new Result(result);
    }
}
