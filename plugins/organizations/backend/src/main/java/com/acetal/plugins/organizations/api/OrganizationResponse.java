package com.acetal.plugins.organizations.api;

import com.acetal.plugins.organizations.OrganizationRepository;
import java.util.*;

/** Explicit HTTP response; persistence records remain internal to the feature. */
public record OrganizationResponse(
        UUID id,
        UUID parentId,
        String code,
        String name,
        String kind,
        boolean enabled,
        int sortNo,
        long version) {
    public OrganizationResponse(
            UUID id,
            UUID parentId,
            String code,
            String name,
            boolean enabled,
            int sortNo,
            long version) {
        this(id, parentId, code, name, "DEPARTMENT", enabled, sortNo, version);
    }

    public OrganizationResponse(
            UUID id, UUID parentId, String code, String name, boolean enabled, long version) {
        this(id, parentId, code, name, "DEPARTMENT", enabled, 0, version);
    }

    public static OrganizationResponse from(OrganizationRepository.Organization value) {
        if (value == null) return null;
        return new OrganizationResponse(
                value.id(),
                value.parentId(),
                value.code(),
                value.name(),
                value.kind() == null ? "DEPARTMENT" : value.kind(),
                value.enabled(),
                value.sortNo(),
                value.version());
    }
}
