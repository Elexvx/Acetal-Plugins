package com.lumira.plugins.smtpsettings;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.lumira.platform.common.AdministrationPort;
import com.lumira.platform.common.PlatformOperation;
import com.lumira.platform.settings.SettingHistoryReader;
import com.lumira.platform.settings.SettingStore;
import com.lumira.platform.settings.SmtpSettings;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import tools.jackson.databind.json.JsonMapper;

class SmtpSettingWorkflowTest {
    @Test
    void rollbackKeepsExplicitCredentialChoiceAndHistoricalData() {
        var store = mock(SettingStore.class);
        var guard = mock(AdministrationPort.class);
        var smtp = mock(SmtpSettingsService.class);
        var mapper = new JsonMapper();
        var data = SmtpSettings.defaults();
        when(store.revision("smtp", 2))
                .thenReturn(
                        Optional.of(
                                new SettingStore.Revision(
                                        2,
                                        mapper.writeValueAsString(data),
                                        "author",
                                        "Publication",
                                        OffsetDateTime.now(),
                                        null)));
        when(smtp.save(eq("admin"), any()))
                .thenReturn(new SmtpSettingsService.View(6, data, true, true));
        var controller =
                new SmtpSettingHistoryController(
                        mock(SettingHistoryReader.class), store, mapper, smtp, guard);
        var result =
                controller.restore(
                        new SmtpSettingHistoryController.RollbackInput(
                                5,
                                2,
                                "Restore",
                                new SmtpSettingHistoryController.RollbackCredentials("KEEP", null)),
                        new UsernamePasswordAuthenticationToken("admin", "unused", List.of()));
        assertEquals(6, result.version());
        assertEquals(data, result.data());
        assertTrue(result.passwordConfigured());
        var order = inOrder(guard, store, smtp);
        order.verify(guard).requireOperationGlobal("admin", PlatformOperation.SMTP_UPDATE);
        order.verify(store).revision("smtp", 2);
        order.verify(smtp)
                .save(
                        "admin",
                        new SmtpSettingsService.Input(
                                5,
                                data,
                                new SmtpSettingsService.Credentials("KEEP", null),
                                "Restore",
                                2L));
    }
}
