package com.acetal.plugins.smtpsettings;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.acetal.platform.common.AdministrationPort;
import com.acetal.platform.common.BoundedBody;
import com.acetal.platform.common.PageResult;
import com.acetal.platform.common.PlatformOperation;
import com.acetal.platform.common.PlatformPageId;
import com.acetal.platform.modules.ModuleEndpoint;
import com.acetal.platform.settings.SettingHistoryReader;
import com.acetal.platform.settings.SettingStore;
import com.acetal.platform.settings.SmtpSettings;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

@RestController
@ModuleEndpoint("smtp-settings")
@RequestMapping("/api/platform/settings/smtp")
public class SmtpSettingHistoryController {
    public record RollbackCredentials(
            String action, @JsonProperty(access = JsonProperty.Access.WRITE_ONLY) String value) {
        @Override
        public String toString() {
            return "RollbackCredentials[redacted]";
        }
    }

    public record RollbackInput(
            long version,
            long sourceVersion,
            String changeReason,
            RollbackCredentials credentials) {}

    public record RollbackView(
            long version,
            SmtpSettings data,
            Boolean passwordConfigured,
            Boolean encryptionConfigured) {}

    private final SettingHistoryReader history;
    private final SettingStore store;
    private final ObjectMapper mapper;
    private final SmtpSettingsService smtp;
    private final AdministrationPort guard;

    public SmtpSettingHistoryController(
            SettingHistoryReader history,
            SettingStore store,
            ObjectMapper mapper,
            SmtpSettingsService smtp,
            AdministrationPort guard) {
        this.history = history;
        this.store = store;
        this.mapper = mapper;
        this.smtp = smtp;
        this.guard = guard;
    }

    @GetMapping("/history")
    public PageResult<SettingHistoryReader.HistoryItem> history(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int pageSize,
            Authentication actor) {
        guard.requireGlobal(actor.getName(), "platform:smtp:access");
        return history.history("smtp", page, pageSize);
    }

    @GetMapping("/history/{version}")
    public SettingHistoryReader.HistoryDetail detail(
            @PathVariable long version, Authentication actor) {
        guard.requireGlobal(actor.getName(), "platform:smtp:access");
        return history.detail("smtp", version);
    }

    @PostMapping("/rollback")
    @Transactional
    public RollbackView restore(
            @BoundedBody(maxBytes = 16384, errorCode = "invalidSettingRevision") @RequestBody
                    RollbackInput input,
            Authentication actor) {
        if (input == null || input.version() < 0 || input.sourceVersion() < 1)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "invalidSettingRevision");
        guard.requirePluginOperationGlobal(actor.getName(), "platform:smtp:access", "platform:smtp:update");
        var revision =
                store.revision("smtp", input.sourceVersion())
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "settingRevisionNotFound"));
        SmtpSettings data = mapper.readValue(revision.payload(), SmtpSettings.class);
        var creds =
                input.credentials() == null
                        ? null
                        : new SmtpSettingsService.Credentials(
                                input.credentials().action(), input.credentials().value());
        var saved =
                smtp.save(
                        actor.getName(),
                        new SmtpSettingsService.Input(
                                input.version(),
                                data,
                                creds,
                                input.changeReason(),
                                input.sourceVersion()));
        return new RollbackView(
                saved.version(),
                saved.data(),
                saved.passwordConfigured(),
                saved.encryptionConfigured());
    }
}
