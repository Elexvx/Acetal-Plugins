package com.lumira.platform.feedback;

import com.lumira.platform.common.*;
import com.lumira.platform.common.AuditPort;
import com.lumira.platform.identity.api.RequestAuthorizationContext;
import com.lumira.plugin.sdk.DataScopeSql;
import java.time.OffsetDateTime;
import java.util.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/** Internal persistence engine with dual-stamped (owner_id + scope_group_id) group data scope. */
@Repository
public class FeedbackStore {
    public static final int MAX_IMAGES = 20;

    public record Summary(
            UUID id,
            UUID ownerId,
            UUID scopeGroupId,
            String ownerName,
            String title,
            String priority,
            String category,
            String status,
            long version,
            OffsetDateTime createdAt,
            OffsetDateTime updatedAt) {
        public Summary(
                UUID id,
                UUID ownerId,
                String ownerName,
                String title,
                String priority,
                String category,
                String status,
                long version,
                OffsetDateTime createdAt,
                OffsetDateTime updatedAt) {
            this(
                    id,
                    ownerId,
                    null,
                    ownerName,
                    title,
                    priority,
                    category,
                    status,
                    version,
                    createdAt,
                    updatedAt);
        }
    }

    public record Detail(
            UUID id,
            UUID ownerId,
            UUID scopeGroupId,
            String title,
            String detailHtml,
            String priority,
            String category,
            String status,
            String adminReply,
            UUID handledBy,
            OffsetDateTime handledAt,
            long version,
            OffsetDateTime createdAt,
            OffsetDateTime updatedAt,
            boolean canUpdateStatus,
            boolean canReply) {
        public Detail(
                UUID id,
                UUID ownerId,
                String title,
                String detailHtml,
                String priority,
                String category,
                String status,
                String adminReply,
                UUID handledBy,
                OffsetDateTime handledAt,
                long version,
                OffsetDateTime createdAt,
                OffsetDateTime updatedAt) {
            this(
                    id,
                    ownerId,
                    null,
                    title,
                    detailHtml,
                    priority,
                    category,
                    status,
                    adminReply,
                    handledBy,
                    handledAt,
                    version,
                    createdAt,
                    updatedAt,
                    false,
                    false);
        }

        public Detail(
                UUID id,
                UUID ownerId,
                String title,
                String detailHtml,
                String priority,
                String category,
                String status,
                String adminReply,
                UUID handledBy,
                OffsetDateTime handledAt,
                long version,
                OffsetDateTime createdAt,
                OffsetDateTime updatedAt,
                boolean canUpdateStatus,
                boolean canReply) {
            this(
                    id,
                    ownerId,
                    null,
                    title,
                    detailHtml,
                    priority,
                    category,
                    status,
                    adminReply,
                    handledBy,
                    handledAt,
                    version,
                    createdAt,
                    updatedAt,
                    canUpdateStatus,
                    canReply);
        }
    }

    public record ImageRecordRef(UUID ownerId, UUID scopeGroupId) {}

    private final JdbcClient jdbc;
    private final AuditPort audit;

    @Autowired
    public FeedbackStore(JdbcClient jdbc, AuditPort audit) {
        this.jdbc = jdbc;
        this.audit = audit;
    }

    private void active(UUID id, String actor) {
        if (id == null
                || actor == null
                || jdbc.sql(
                                "SELECT id FROM platform_user WHERE id=:id AND username=:actor AND"
                                        + " enabled FOR SHARE")
                        .param("id", id)
                        .param("actor", actor)
                        .query(UUID.class)
                        .optional()
                        .isEmpty()) throw fail(HttpStatus.UNAUTHORIZED, "unauthorized");
    }

    @Transactional
    public Detail create(
            UUID owner,
            String actor,
            String title,
            String html,
            String priority,
            String category,
            FeedbackPolicy policy) {
        return create(owner, null, actor, title, html, priority, category, policy);
    }

    @Transactional
    public Detail create(
            UUID owner,
            UUID scopeGroupId,
            String actor,
            String title,
            String html,
            String priority,
            String category,
            FeedbackPolicy policy) {
        var content = FeedbackContent.validate(title, html);
        active(owner, actor);
        String value =
                priority == null || priority.isBlank()
                        ? policy.defaultPriority()
                        : priority.strip().toUpperCase(Locale.ROOT);
        if (!policy.priorities().contains(value))
            throw fail(HttpStatus.BAD_REQUEST, "invalidFeedback");
        String categoryValue = category == null ? "" : category.strip().toUpperCase(Locale.ROOT);
        if (!policy.categories().contains(categoryValue))
            throw fail(HttpStatus.BAD_REQUEST, "invalidFeedback");
        UUID id = UUID.randomUUID();
        jdbc.sql(
                        "INSERT INTO"
                                + " platform_feedback(id,owner_id,scope_group_id,title,detail_html,priority,category,status)"
                                + " VALUES(:id,:owner,:scopeGroup,:title,:html,:priority,:category,:status)")
                .param("id", id)
                .param("owner", owner)
                .param("scopeGroup", scopeGroupId)
                .param("title", content.title())
                .param("html", content.detailHtml())
                .param("priority", value)
                .param("category", categoryValue)
                .param("status", policy.initialStatus())
                .update();
        attachImages(id, owner, FeedbackContent.imageIds(content.detailHtml()));
        UUID auditOperationId = UUID.randomUUID();
        audit.append(auditOperationId, actor, "feedback.created", id);
        return findOwned(owner, id);
    }

    /** Bind only ready normalized files owned by the feedback author. */
    @Transactional
    public void attachImages(UUID feedbackId, UUID owner, Collection<UUID> imageIds) {
        if (feedbackId == null || owner == null || imageIds == null || imageIds.size() > MAX_IMAGES)
            throw fail(HttpStatus.BAD_REQUEST, "invalidFeedback");
        for (UUID fileId : new LinkedHashSet<>(imageIds)) {
            if (fileId == null
                    || jdbc.sql(
                                    "SELECT id FROM platform_file WHERE id=:id AND owner_id=:owner"
                                            + " AND state='READY' AND media_type='image/png' FOR"
                                            + " UPDATE")
                            .param("id", fileId)
                            .param("owner", owner)
                            .query(UUID.class)
                            .optional()
                            .isEmpty()) throw fail(HttpStatus.BAD_REQUEST, "invalidFeedback");
            jdbc.sql(
                            "INSERT INTO platform_feedback_file(feedback_id,file_id)"
                                    + " VALUES(:feedback,:file)")
                    .param("feedback", feedbackId)
                    .param("file", fileId)
                    .update();
        }
    }

    private static final String DETAIL_COLUMNS =
            "SELECT f.id,f.owner_id,f.scope_group_id,f.title,f.detail_html,f.priority,f.category,"
                    + "f.status,f.admin_reply,f.handled_by,f.handled_at,f.version,f.created_at,"
                    + "f.updated_at,false AS can_update_status,false AS can_reply FROM platform_feedback f";

    @Transactional(readOnly = true)
    public Detail findOwned(UUID owner, UUID id) {
        Objects.requireNonNull(owner, "owner");
        return jdbc.sql(DETAIL_COLUMNS + " WHERE f.id=:id AND f.owner_id=:owner")
                .param("id", id)
                .param("owner", owner)
                .query(Detail.class)
                .optional()
                .orElseThrow(() -> fail(HttpStatus.NOT_FOUND, "feedbackNotFound"));
    }

    @Transactional(readOnly = true)
    public Detail findForManagement(UUID id) {
        return jdbc.sql(DETAIL_COLUMNS + " WHERE f.id=:id")
                .param("id", id)
                .query(Detail.class)
                .optional()
                .orElseThrow(() -> fail(HttpStatus.NOT_FOUND, "feedbackNotFound"));
    }

    @Transactional
    public Detail findForManagementForUpdate(UUID id) {
        return jdbc.sql(DETAIL_COLUMNS + " WHERE f.id=:id FOR UPDATE")
                .param("id", id)
                .query(Detail.class)
                .optional()
                .orElseThrow(() -> fail(HttpStatus.NOT_FOUND, "feedbackNotFound"));
    }

    @Transactional
    public Detail handle(
            UUID handler,
            String actor,
            UUID id,
            long version,
            String status,
            String reply,
            FeedbackPolicy policy) {
        active(handler, actor);
        if (status == null || !policy.statuses().containsKey(status) || version < 1)
            throw fail(HttpStatus.BAD_REQUEST, "invalidFeedback");
        String normalized = FeedbackContent.reply(reply);
        var current =
                jdbc.sql(DETAIL_COLUMNS + " WHERE f.id=:id FOR UPDATE")
                        .param("id", id)
                        .query(Detail.class)
                        .optional()
                        .orElseThrow(() -> fail(HttpStatus.NOT_FOUND, "feedbackNotFound"));
        if (current.version() != version) throw fail(HttpStatus.CONFLICT, "staleRecord");
        boolean terminal = policy.statuses().get(status);
        jdbc.sql(
                        "UPDATE platform_feedback SET"
                                + " status=:status,admin_reply=:reply,handled_by=:handler,handled_at=CASE"
                                + " WHEN :terminal THEN clock_timestamp() ELSE NULL"
                                + " END,version=version+1,updated_at=clock_timestamp() WHERE id=:id")
                .param("status", status)
                .param("reply", normalized)
                .param("handler", handler)
                .param("terminal", terminal)
                .param("id", id)
                .update();
        UUID auditOperationId = UUID.randomUUID();
        audit.append(auditOperationId, actor, "feedback.handled", id);
        return findForManagement(id);
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public PageResult<Summary> listOwned(
            UUID owner, PageRequest page, String status, String priority, String category) {
        return list(
                Objects.requireNonNull(owner, "owner"), false, page, status, priority, category);
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public PageResult<Summary> listForManagement(
            PageRequest page, String status, String priority, String category) {
        return list(null, true, page, status, priority, category);
    }

    /**
     * Lists rows visible through dual-stamped (owner_id + scope_group_id) data scope across both
     * the feedback page grant and the read action grant.
     */
    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public PageResult<Summary> listForManagement(
            PageRequest page,
            String status,
            String priority,
            String category,
            String actor,
            RequestAuthorizationContext context,
            boolean includeDeletedOwners) {
        boolean previewActive = context != null && context.previewActive();
        String recordScope =
                DataScopeSql.recordPredicate(
                        "f.owner_id",
                        "f.scope_group_id",
                        previewActive,
                        "accessPermission",
                        "readPermission");
        String scope =
                "("
                        + recordScope
                        + " OR (:includeDeletedOwners AND (f.owner_id IS NULL OR"
                        + " (u.id=f.owner_id AND u.deleted_at IS NOT NULL))))";
        var params = new HashMap<String, Object>();
        params.put("accessPermission", FeedbackService.ACCESS);
        params.put("readPermission", FeedbackService.READ);
        params.put("includeDeletedOwners", includeDeletedOwners);
        DataScopeSql.bindContext(
                params,
                actor,
                previewActive,
                previewActive ? context.targetRoleId() : null,
                previewActive ? context.preview().roleVersion() : null);
        return list(page, status, priority, category, scope, params);
    }

    @Transactional(readOnly = true)
    public boolean isDeletedOwner(UUID ownerId) {
        return jdbc.sql(
                        "SELECT EXISTS(SELECT 1 FROM platform_user WHERE id=:owner AND"
                                + " deleted_at IS NOT NULL)")
                .param("owner", ownerId)
                .query(Boolean.class)
                .single();
    }

    /** Returns candidate ticket (owner, scopeGroup) stamps for an image. */
    @Transactional(readOnly = true)
    public List<ImageRecordRef> findManagementImageRecords(UUID imageId) {
        return jdbc.sql(
                        "SELECT DISTINCT f.owner_id, f.scope_group_id FROM platform_feedback_file ff"
                                + " JOIN platform_feedback f ON f.id=ff.feedback_id"
                                + " WHERE ff.file_id=:image")
                .param("image", imageId)
                .query(ImageRecordRef.class)
                .list();
    }

    @Transactional(readOnly = true)
    public List<UUID> findManagementImageOwners(UUID imageId) {
        return jdbc.sql(
                        "SELECT DISTINCT f.owner_id FROM platform_feedback_file ff"
                                + " JOIN platform_feedback f ON f.id=ff.feedback_id"
                                + " WHERE ff.file_id=:image")
                .param("image", imageId)
                .query(UUID.class)
                .list();
    }

    private PageResult<Summary> list(
            UUID owner,
            boolean all,
            PageRequest page,
            String status,
            String priority,
            String category) {
        String scope = all ? "true" : "f.owner_id=:owner";
        var params = new HashMap<String, Object>();
        if (!all) params.put("owner", owner);
        return list(page, status, priority, category, scope, params);
    }

    private PageResult<Summary> list(
            PageRequest page,
            String status,
            String priority,
            String category,
            String scope,
            Map<String, Object> params) {
        String from = " FROM platform_feedback f LEFT JOIN platform_user u ON u.id=f.owner_id";
        String filter =
                " WHERE "
                        + scope
                        + " AND (:status='' OR f.status=:status) AND (:priority='' OR"
                        + " f.priority=:priority) AND (:category='' OR f.category=:category) AND"
                        + " (:search='' OR strpos(lower(f.title),lower(:search))>0)";
        var fieldFilter =
                PageFilterSql.build(
                        page,
                        Map.of(
                                "title",
                                "f.title",
                                "ownerName",
                                "coalesce(u.display_name,u.username)",
                                "status",
                                "f.status",
                                "priority",
                                "f.priority",
                                "category",
                                "f.category",
                                "updatedAt",
                                "f.updated_at"),
                        Set.of("updatedAt"));
        params = new HashMap<>(params);
        params.put("status", status == null ? "" : status);
        params.put("priority", priority == null ? "" : priority);
        params.put("category", category == null ? "" : category);
        params.put("search", page.search());
        params.putAll(fieldFilter.parameters());
        long count =
                jdbc.sql("SELECT count(*)" + from + filter + fieldFilter.sql())
                        .params(params)
                        .query(Long.class)
                        .single();
        var rows =
                jdbc.sql(
                                "SELECT f.id,f.owner_id,f.scope_group_id,coalesce(u.display_name,u.username) AS"
                                        + " owner_name,f.title,f.priority,f.category,f.status,f.version,f.created_at,f.updated_at"
                                        + from
                                        + filter
                                        + fieldFilter.sql()
                                        + " ORDER BY f.created_at DESC,f.id DESC LIMIT :limit"
                                        + " OFFSET :offset")
                        .params(params)
                        .param("limit", page.pageSize())
                        .param("offset", page.offset())
                        .query(Summary.class)
                        .list();
        return new PageResult<>(rows, count, page.page(), page.pageSize());
    }

    private static ResponseStatusException fail(HttpStatus status, String code) {
        return new ResponseStatusException(status, code);
    }
}
