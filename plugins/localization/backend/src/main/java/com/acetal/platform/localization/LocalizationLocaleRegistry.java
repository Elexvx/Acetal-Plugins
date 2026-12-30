package com.acetal.platform.localization;

import com.acetal.platform.common.LocaleRegistryPort;
import org.springframework.stereotype.Component;

@Component
public class LocalizationLocaleRegistry implements LocaleRegistryPort {
    private final LocalizationLocaleRepository locales;

    public LocalizationLocaleRegistry(LocalizationLocaleRepository locales) {
        this.locales = locales;
    }

    @Override
    public boolean enabled(String locale) {
        return locales.exists(locale);
    }
}
