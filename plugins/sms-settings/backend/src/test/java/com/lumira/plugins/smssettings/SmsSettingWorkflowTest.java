package com.lumira.plugins.smssettings;

import static org.mockito.Mockito.*;

import com.lumira.platform.common.AdministrationPort;
import com.lumira.platform.common.PlatformPageId;
import com.lumira.platform.settings.SettingHistoryReader;
import com.lumira.platform.settings.SettingStore;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.result.MockMvcResultMatchers;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import tools.jackson.databind.json.JsonMapper;

class SmsSettingWorkflowTest {
    @Test
    void concreteHistoryRouteBindsVersionWithoutHostFallback() throws Exception {
        var history = mock(SettingHistoryReader.class);
        var guard = mock(AdministrationPort.class);
        when(history.detail("sms", 2))
                .thenReturn(
                        new SettingHistoryReader.HistoryDetail(
                                2,
                                Map.of("sender", "Retained"),
                                "admin",
                                "Publication",
                                OffsetDateTime.now(),
                                null));
        var mvc =
                MockMvcBuilders.standaloneSetup(
                                new SmsSettingHistoryController(
                                        history,
                                        mock(SettingStore.class),
                                        new JsonMapper(),
                                        mock(SmsSettingsService.class),
                                        guard))
                        .build();
        mvc.perform(
                        MockMvcRequestBuilders.get("/api/platform/settings/sms/history/2")
                                .principal(
                                        new UsernamePasswordAuthenticationToken(
                                                "admin", "unused", List.of())))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andExpect(MockMvcResultMatchers.jsonPath("$.version").value(2));
        verify(guard).requirePageGlobal("admin", PlatformPageId.SMS);
        verify(history).detail("sms", 2);
    }
}
