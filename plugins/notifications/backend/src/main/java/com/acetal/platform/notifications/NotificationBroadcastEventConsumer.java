package com.acetal.platform.notifications;

import com.acetal.platform.common.DurableEventConsumerPort;
import com.acetal.platform.common.MailSender;
import com.acetal.platform.common.SmsSender;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ObjectNode;

/** Dispatches an administrator broadcast snapshot to selected channels (in-app, email, SMS). */
public final class NotificationBroadcastEventConsumer implements DurableEventConsumerPort {
    private static final int MAX_RECIPIENTS_PER_EVENT = 500;
    private static final int DEFAULT_EXTERNAL_TTL_SECONDS = 86_400;
    private static final int MAX_EXTERNAL_TTL_SECONDS = 86_400 * 7;
    private static final int MAX_SMS_LENGTH = 500;

    private final NotificationStore store;
    private final ObjectMapper mapper;
    private final JdbcClient jdbc;
    private final MailSender mailSender;
    private final SmsSender smsSender;

    public NotificationBroadcastEventConsumer(NotificationStore store, ObjectMapper mapper) {
        this(store, mapper, null, null, null);
    }

    @Autowired
    public NotificationBroadcastEventConsumer(
            NotificationStore store,
            ObjectMapper mapper,
            ObjectProvider<JdbcClient> jdbc,
            ObjectProvider<MailSender> mailSender,
            ObjectProvider<SmsSender> smsSender) {
        this.store = store;
        this.mapper = mapper;
        this.jdbc = jdbc == null ? null : jdbc.getIfAvailable();
        this.mailSender = mailSender == null ? null : mailSender.getIfAvailable();
        this.smsSender = smsSender == null ? null : smsSender.getIfAvailable();
    }

    @Override
    public String sourceType() {
        return NotificationAdminService.BROADCAST_SOURCE;
    }

    @Override
    public String eventType() {
        return NotificationAdminService.BROADCAST_EVENT;
    }

    @Override
    public void consume(Event event) {
        consumeWithResult(event);
    }

    @Override
    public ConsumptionResult consumeWithResult(Event event) {
        JsonNode payload = parse(event);
        UUID broadcastId = uuid(payload, "broadcastId");
        int chunk = integer(payload, "chunk");
        if (chunk < 0 || !event.eventKey().equals("broadcast:" + broadcastId + ":" + chunk))
            throw new IllegalArgumentException("Invalid notification broadcast key");

        JsonNode recipientNodes = payload.path("recipients");
        if (!recipientNodes.isArray()
                || recipientNodes.isEmpty()
                || recipientNodes.size() > MAX_RECIPIENTS_PER_EVENT)
            throw new IllegalArgumentException("Invalid notification recipients");
        LinkedHashSet<UUID> recipients = new LinkedHashSet<>();
        for (JsonNode node : recipientNodes) {
            UUID recipient = UUID.fromString(requiredText(node));
            if (!recipients.add(recipient))
                throw new IllegalArgumentException("Duplicate notification recipient");
        }

        Set<String> channels = parseChannels(payload);
        String title = boundedText(payload, "title", 200);
        String body = boundedText(payload, "body", 4_000);
        String href = nullableText(payload, "href");
        if (href != null) href = NotificationHref.normalize(href);
        OffsetDateTime expiresAt = nullableExpiry(payload);
        if (expiresAt != null && !expiresAt.isAfter(OffsetDateTime.now()))
            return ConsumptionResult.of(
                    recipients.size(),
                    0,
                    Map.of("EXPIRED", recipients.size()),
                    "EXPIRED_ALL");

        int externalTtl = computeExternalTtl(expiresAt);
        var skipped = new LinkedHashMap<String, Integer>();
        int delivered = 0;
        String resultCode = "DELIVERED";

        if (channels.contains(NotificationAdminService.CHANNEL_IN_APP)) {
            ObjectNode params = mapper.createObjectNode();
            params.put("title", title);
            params.put("body", body);
            String serialized = mapper.writeValueAsString(params);
            String normalizedHref = href;
            List<NotificationStore.CreateRequest> requests =
                    recipients.stream()
                            .map(
                                    recipient ->
                                            new NotificationStore.CreateRequest(
                                                    recipient,
                                                    event.id(),
                                                    "broadcast:" + broadcastId + ":" + recipient,
                                                    "broadcast",
                                                    "notificationCustomTitle",
                                                    "notificationCustomBody",
                                                    serialized,
                                                    normalizedHref,
                                                    expiresAt))
                            .toList();
            NotificationStore.BatchResult inAppResult = store.createBatchWithResult(requests);
            delivered += inAppResult.inboxCreated();
            inAppResult.skippedByReason().forEach((k, v) -> skipped.merge(k, v, Integer::sum));
            resultCode = inAppResult.resultCode();
        }

        if (channels.contains(NotificationAdminService.CHANNEL_EMAIL)) {
            delivered +=
                    dispatchEmail(broadcastId, recipients, title, body, href, externalTtl, skipped);
        }

        if (channels.contains(NotificationAdminService.CHANNEL_SMS)) {
            delivered += dispatchSms(broadcastId, recipients, title, body, externalTtl, skipped);
        }

        return ConsumptionResult.of(recipients.size(), delivered, skipped, resultCode);
    }

    private int dispatchEmail(
            UUID broadcastId,
            Set<UUID> recipients,
            String title,
            String body,
            String href,
            int ttlSeconds,
            Map<String, Integer> skipped) {
        if (jdbc == null || mailSender == null || !mailSender.ready()) {
            skipped.merge("EMAIL_UNAVAILABLE", recipients.size(), Integer::sum);
            return 0;
        }
        Map<UUID, String> emails = new LinkedHashMap<>();
        jdbc.sql(
                        "SELECT user_id, email FROM platform_account_email "
                                + "WHERE user_id IN (:ids) AND email IS NOT NULL AND verified_at IS NOT NULL")
                .param("ids", recipients)
                .query(
                        rs -> {
                            emails.put(
                                    UUID.fromString(rs.getString("user_id")),
                                    rs.getString("email"));
                        });
        String text = href == null ? body : body + "\n\n" + href;
        int sent = 0;
        for (UUID recipient : recipients) {
            String email = emails.get(recipient);
            if (email == null || email.isBlank()) {
                skipped.merge("NO_EMAIL", 1, Integer::sum);
                continue;
            }
            UUID operationId =
                    UUID.nameUUIDFromBytes(
                            ("notification-email:" + broadcastId + ":" + recipient)
                                    .getBytes(StandardCharsets.UTF_8));
            if (mailSender.enqueue(operationId, email, title, text, ttlSeconds)) sent++;
        }
        return sent;
    }

    private int dispatchSms(
            UUID broadcastId,
            Set<UUID> recipients,
            String title,
            String body,
            int ttlSeconds,
            Map<String, Integer> skipped) {
        if (jdbc == null || smsSender == null || !smsSender.ready()) {
            skipped.merge("SMS_UNAVAILABLE", recipients.size(), Integer::sum);
            return 0;
        }
        Map<UUID, String> phones = new LinkedHashMap<>();
        jdbc.sql(
                        "SELECT user_id, phone FROM platform_account_phone "
                                + "WHERE user_id IN (:ids) AND phone IS NOT NULL AND verified_at IS NOT NULL")
                .param("ids", recipients)
                .query(
                        rs -> {
                            phones.put(
                                    UUID.fromString(rs.getString("user_id")),
                                    rs.getString("phone"));
                        });
        String raw = title + ": " + body;
        String text =
                raw.length() <= MAX_SMS_LENGTH ? raw : raw.substring(0, MAX_SMS_LENGTH - 3) + "...";
        int sent = 0;
        for (UUID recipient : recipients) {
            String phone = phones.get(recipient);
            if (phone == null || phone.isBlank()) {
                skipped.merge("NO_SMS", 1, Integer::sum);
                continue;
            }
            UUID operationId =
                    UUID.nameUUIDFromBytes(
                            ("notification-sms:" + broadcastId + ":" + recipient)
                                    .getBytes(StandardCharsets.UTF_8));
            if (smsSender.enqueue(operationId, phone, text, ttlSeconds)) sent++;
        }
        return sent;
    }

    private static int computeExternalTtl(OffsetDateTime expiresAt) {
        if (expiresAt == null) return DEFAULT_EXTERNAL_TTL_SECONDS;
        long seconds = Duration.between(OffsetDateTime.now(), expiresAt).getSeconds();
        return (int) Math.clamp(seconds, 60L, MAX_EXTERNAL_TTL_SECONDS);
    }

    private static Set<String> parseChannels(JsonNode payload) {
        JsonNode nodes = payload.path("channels");
        if (nodes.isMissingNode() || nodes.isNull()) {
            return Set.of(NotificationAdminService.CHANNEL_IN_APP);
        }
        if (!nodes.isArray() || nodes.isEmpty())
            throw new IllegalArgumentException("Invalid notification channels");
        var channels = new LinkedHashSet<String>();
        for (JsonNode node : nodes) {
            String code = requiredText(node).strip().toUpperCase(Locale.ROOT);
            if (!Set.of(
                            NotificationAdminService.CHANNEL_IN_APP,
                            NotificationAdminService.CHANNEL_EMAIL,
                            NotificationAdminService.CHANNEL_SMS)
                    .contains(code))
                throw new IllegalArgumentException("Invalid notification channel: " + code);
            channels.add(code);
        }
        return Set.copyOf(channels);
    }

    private JsonNode parse(Event event) {
        if (event == null
                || !sourceType().equals(event.sourceType())
                || !eventType().equals(event.eventType())
                || event.id() == null)
            throw new IllegalArgumentException("Invalid notification broadcast event");
        JsonNode payload = mapper.readTree(event.payload());
        if (payload == null || !payload.isObject())
            throw new IllegalArgumentException("Invalid notification broadcast payload");
        return payload;
    }

    private static UUID uuid(JsonNode payload, String name) {
        return UUID.fromString(requiredText(payload.path(name)));
    }

    private static int integer(JsonNode payload, String name) {
        JsonNode value = payload.path(name);
        if (!value.isIntegralNumber() || !value.canConvertToInt())
            throw new IllegalArgumentException("Invalid notification broadcast payload");
        return value.intValue();
    }

    private static String boundedText(JsonNode payload, String name, int max) {
        String value = requiredText(payload.path(name));
        String normalized = value.strip();
        if (normalized.isEmpty()
                || normalized.length() > max
                || normalized.codePoints().anyMatch(Character::isISOControl))
            throw new IllegalArgumentException("Invalid notification broadcast payload");
        return normalized;
    }

    private static String nullableText(JsonNode payload, String name) {
        JsonNode value = payload.path(name);
        if (value.isMissingNode() || value.isNull()) return null;
        return requiredText(value);
    }

    private static OffsetDateTime nullableExpiry(JsonNode payload) {
        String value = nullableText(payload, "expiresAt");
        if (value == null) return null;
        try {
            return OffsetDateTime.parse(value);
        } catch (java.time.format.DateTimeParseException invalid) {
            throw new IllegalArgumentException("Invalid notification expiry", invalid);
        }
    }

    private static String requiredText(JsonNode value) {
        if (value == null || !value.isTextual())
            throw new IllegalArgumentException("Invalid notification broadcast payload");
        return value.textValue();
    }
}
