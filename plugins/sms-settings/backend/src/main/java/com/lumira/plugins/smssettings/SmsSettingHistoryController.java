package com.lumira.plugins.smssettings;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.lumira.platform.common.AdministrationPort;
import com.lumira.platform.common.BoundedBody;
import com.lumira.platform.common.PageResult;
import com.lumira.platform.common.PlatformOperation;
import com.lumira.platform.common.PlatformPageId;
import com.lumira.platform.modules.ModuleEndpoint;
import com.lumira.platform.settings.SettingHistoryReader;
import com.lumira.platform.settings.SettingStore;
import com.lumira.platform.settings.SmsSettings;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

@RestController
@ModuleEndpoint("sms-settings")
@RequestMapping("/api/platform/settings/sms")
public class SmsSettingHistoryController {
    public record SmsRollbackCredentials(
            String action, @JsonProperty(access = JsonProperty.Access.WRITE_ONLY) String value) {
        @Override
        public String toString() {
            return "SmsRollbackCredentials[redacted]";
        }
    }

    public record SmsRollbackInput(
            long version,
            long sourceVersion,
            String changeReason,
            SmsRollbackCredentials credentials) {}

    public record SmsRollbackView(
            long version,
            SmsSettings data,
            Boolean credentialConfigured,
            Boolean encryptionConfigured) {}

    private final SettingHistoryReader reader;
    private final SettingStore settings;
    private final ObjectMapper json;
    private final SmsSettingsService smsService;
    private final AdministrationPort adminGuard;

    public SmsSettingHistoryController(
            SettingHistoryReader reader,
            SettingStore settings,
            ObjectMapper json,
            SmsSettingsService smsService,
            AdministrationPort adminGuard) {
        this.reader = reader;
        this.settings = settings;
        this.json = json;
        this.smsService = smsService;
        this.adminGuard = adminGuard;
    }

    @GetMapping("/history")
    public PageResult<SettingHistoryReader.HistoryItem> history(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int pageSize,
            Authentication actor) {
        adminGuard.requirePageGlobal(actor.getName(), PlatformPageId.SMS);
        return reader.history("sms", page, pageSize);
    }

    @GetMapping("/history/{version}")
    public SettingHistoryReader.HistoryDetail detail(
            @PathVariable long version, Authentication actor) {
        adminGuard.requirePageGlobal(actor.getName(), PlatformPageId.SMS);
        return reader.detail("sms", version);
    }

    @PostMapping("/rollback")
    @Transactional
    public SmsRollbackView restore(
            @BoundedBody(maxBytes = 16384, errorCode = "invalidSettingRevision") @RequestBody
                    SmsRollbackInput input,
            Authentication actor) {
        if (input == null || input.version() < 0 || input.sourceVersion() < 1)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "invalidSettingRevision");
        adminGuard.requireOperationGlobal(actor.getName(), PlatformOperation.SMS_UPDATE);
        var target =
                settings.revision("sms", input.sourceVersion())
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "settingRevisionNotFound"));
        SmsSettings restored = json.readValue(target.payload(), SmsSettings.class);
        var creds =
                input.credentials() == null
                        ? null
                        : new SmsSettingsService.Credentials(
                                input.credentials().action(), input.credentials().value());
        var saved =
                smsService.save(
                        actor.getName(),
                        new SmsSettingsService.Input(
                                input.version(),
                                restored,
                                creds,
                                input.changeReason(),
                                input.sourceVersion()));
        return new SmsRollbackView(
                saved.version(),
                saved.data(),
                saved.credentialConfigured(),
                saved.encryptionConfigured());
    }
}
