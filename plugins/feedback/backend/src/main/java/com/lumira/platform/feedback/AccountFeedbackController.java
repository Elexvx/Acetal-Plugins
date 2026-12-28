package com.lumira.platform.feedback;

import com.lumira.platform.common.BoundedBody;
import com.lumira.platform.common.ClientAddressPort;
import com.lumira.platform.common.FileContentPort;
import com.lumira.platform.common.PageRequest;
import com.lumira.platform.common.PageResult;
import com.lumira.platform.common.RateLimitExceededException;
import com.lumira.platform.common.UploadRateLimitPort;
import com.lumira.platform.modules.ModuleEndpoint;
import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.util.Map;
import java.util.UUID;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * 面向已登录用户的零后台 RBAC 权限个人工单自服务接口（仅限查看与提交本人单据）。 Zero-RBAC self-service feedback endpoints for
 * authenticated users, strictly scoped to the caller's own tickets.
 */
@RestController
@RequestMapping("/api/account/feedback")
@ModuleEndpoint("feedback")
public class AccountFeedbackController {
    private final FeedbackService service;
    private final UploadRateLimitPort limiter;
    private final ClientAddressPort addresses;
    private final FileContentPort files;

    public AccountFeedbackController(
            FeedbackService service,
            UploadRateLimitPort limiter,
            ClientAddressPort addresses,
            FileContentPort files) {
        this.service = service;
        this.limiter = limiter;
        this.addresses = addresses;
        this.files = files;
    }

    @GetMapping
    public PageResult<FeedbackStore.Summary> mine(
            Authentication auth,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int pageSize,
            @RequestParam(defaultValue = "") String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String priority,
            @RequestParam(required = false) String category,
            @RequestParam Map<String, String> parameters) {
        PageRequest request = PageRequest.fromQueryParameters(page, pageSize, search, parameters);
        return service.selfList(
                auth.getName(),
                request,
                request.filters().getOrDefault("status", status),
                request.filters().getOrDefault("priority", priority),
                request.filters().getOrDefault("category", category));
    }

    @GetMapping("/{id}")
    public FeedbackStore.Detail detail(Authentication auth, @PathVariable UUID id) {
        return service.selfDetail(auth.getName(), id);
    }

    @GetMapping("/options")
    public FeedbackCatalog.Catalog options(Authentication auth) {
        return service.selfOptions(auth.getName());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FeedbackStore.Detail create(
            Authentication auth,
            @BoundedBody(maxBytes = 810000, errorCode = "invalidFeedback") @RequestBody
                    FeedbackService.Create input) {
        return service.selfCreate(auth.getName(), input);
    }

    @PostMapping(path = "/images", consumes = MediaType.APPLICATION_OCTET_STREAM_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public FeedbackService.ImageUpload uploadImage(
            @RequestParam String filename, Authentication auth, HttpServletRequest request)
            throws IOException {
        if (!limiter.allow(auth.getName(), addresses.resolve(request)))
            throw new RateLimitExceededException("uploadRateLimited");
        try {
            return service.selfUploadImage(
                    auth.getName(),
                    filename,
                    request.getInputStream(),
                    request.getContentLengthLong());
        } catch (FileContentPort.InvalidImage error) {
            throw new org.springframework.web.server.ResponseStatusException(
                    "imageTooLarge".equals(error.getMessage())
                            ? HttpStatus.PAYLOAD_TOO_LARGE
                            : HttpStatus.BAD_REQUEST,
                    error.getMessage());
        }
    }

    @GetMapping("/images/{id}")
    public ResponseEntity<InputStreamResource> image(@PathVariable UUID id, Authentication auth)
            throws IOException {
        var img = service.selfImage(auth.getName(), id);
        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_PNG)
                .contentLength(img.sizeBytes())
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .header("X-Content-Type-Options", "nosniff")
                .body(new InputStreamResource(files.openContentImage(img)));
    }
}
