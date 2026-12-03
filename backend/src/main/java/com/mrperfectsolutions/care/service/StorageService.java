package com.mrperfectsolutions.care.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import com.mrperfectsolutions.care.config.AppProperties;
import com.mrperfectsolutions.care.domain.entity.ComplaintAttachment;
import com.mrperfectsolutions.care.domain.enums.AttachmentType;
import com.mrperfectsolutions.care.exception.BadRequestException;
import com.mrperfectsolutions.care.exception.ResourceNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class StorageService {

    private static final Logger log = LoggerFactory.getLogger(StorageService.class);

    private static final long MAX_IMAGE_OR_DOC_BYTES = 10L * 1024 * 1024;
    private static final long MAX_VIDEO_BYTES = 25L * 1024 * 1024;

    private static final Set<String> ALLOWED_IMAGE_MIME = Set.of("image/jpeg", "image/png", "image/webp");
    private static final Set<String> ALLOWED_INVOICE_MIME = Set.of("image/jpeg", "image/png", "image/webp", "application/pdf");
    private static final Set<String> ALLOWED_VIDEO_MIME = Set.of("video/mp4", "video/quicktime", "video/webm");

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp", "pdf", "mp4", "mov", "webm");

    private final AppProperties appProperties;
    private final Cloudinary cloudinary;

    public StorageService(AppProperties appProperties) {
        this.appProperties = appProperties;
        if (appProperties.getCloudinary().isConfigured()) {
            this.cloudinary = new Cloudinary(ObjectUtils.asMap(
                    "cloud_name", appProperties.getCloudinary().getCloudName(),
                    "api_key", appProperties.getCloudinary().getApiKey(),
                    "api_secret", appProperties.getCloudinary().getApiSecret(),
                    "secure", true
            ));
        } else {
            this.cloudinary = null;
        }
    }

    public StoredFileResult storeAttachment(MultipartFile file, AttachmentType type, String folderSuffix) {
        validateFile(file, type);
        String originalFilename = sanitizeFilename(file.getOriginalFilename());
        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase() : "application/octet-stream";

        if (cloudinary != null) {
            return uploadToCloudinary(file, originalFilename, contentType, folderSuffix);
        }
        if (appProperties.getStorage().isAllowLocalFallback()) {
            return storeLocally(file, originalFilename, contentType, folderSuffix);
        }
        throw new BadRequestException("Cloudinary file storage is not configured in this environment.");
    }

    public byte[] loadBytes(ComplaintAttachment attachment) {
        if ("LOCAL".equalsIgnoreCase(attachment.getStorageProvider())) {
            try {
                Path baseDir = Paths.get(appProperties.getStorage().getLocalFallbackDir()).toAbsolutePath().normalize();
                Path target = Paths.get(attachment.getFileUrl()).toAbsolutePath().normalize();
                if (!target.startsWith(baseDir) || !Files.exists(target)) {
                    throw new ResourceNotFoundException("Attachment file not found.");
                }
                return Files.readAllBytes(target);
            } catch (IOException ex) {
                throw new ResourceNotFoundException("Attachment file could not be read.");
            }
        }
        try (InputStream in = URI.create(attachment.getFileUrl()).toURL().openStream()) {
            return in.readAllBytes();
        } catch (IOException ex) {
            log.warn("Failed fetching attachment {} from remote storage: {}", attachment.getId(), ex.getMessage());
            throw new ResourceNotFoundException("Attachment file could not be retrieved.");
        }
    }

    private StoredFileResult uploadToCloudinary(MultipartFile file, String originalFilename, String contentType, String folderSuffix) {
        try {
            String resourceType = contentType.startsWith("video/")
                    ? "video"
                    : ("application/pdf".equals(contentType) ? "raw" : "image");

            String folder = appProperties.getCloudinary().getFolder() + "/" + folderSuffix;
            Map<?, ?> result = cloudinary.uploader().upload(
                    file.getBytes(),
                    ObjectUtils.asMap(
                            "folder", folder,
                            "resource_type", resourceType,
                            "type", "authenticated",
                            "use_filename", false,
                            "unique_filename", true
                    )
            );
            String publicId = String.valueOf(result.get("public_id"));
            String secureUrl = String.valueOf(result.get("secure_url"));
            return new StoredFileResult("CLOUDINARY", publicId, secureUrl, originalFilename, contentType, file.getSize());
        } catch (Exception ex) {
            log.error("Cloudinary upload failed: {}", ex.getMessage());
            throw new BadRequestException("Failed to upload attachment to storage.");
        }
    }

    private StoredFileResult storeLocally(MultipartFile file, String originalFilename, String contentType, String folderSuffix) {
        try {
            Path dir = Paths.get(appProperties.getStorage().getLocalFallbackDir(), folderSuffix)
                    .toAbsolutePath().normalize();
            Files.createDirectories(dir);

            String ext = getExtension(originalFilename);
            String storedName = UUID.randomUUID() + (ext.isEmpty() ? "" : "." + ext);
            Path target = dir.resolve(storedName).normalize();
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
            }
            return new StoredFileResult("LOCAL", storedName, target.toString(), originalFilename, contentType, file.getSize());
        } catch (IOException ex) {
            throw new BadRequestException("Could not store uploaded file locally.");
        }
    }

    public void validateFile(MultipartFile file, AttachmentType type) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Uploaded file cannot be empty.");
        }
        String name = sanitizeFilename(file.getOriginalFilename());
        String ext = getExtension(name);
        if (!ALLOWED_EXTENSIONS.contains(ext)) {
            throw new BadRequestException("Unsupported file extension: ." + ext);
        }

        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase() : "";
        if (type == AttachmentType.VIDEO_EVIDENCE) {
            if (!ALLOWED_VIDEO_MIME.contains(contentType)) {
                throw new BadRequestException("Video evidence must be MP4, MOV, or WEBM.");
            }
            if (file.getSize() > MAX_VIDEO_BYTES) {
                throw new BadRequestException("Video evidence must be 25 MB or smaller.");
            }
        } else if (type == AttachmentType.INVOICE) {
            if (!ALLOWED_INVOICE_MIME.contains(contentType)) {
                throw new BadRequestException("Invoice must be JPG, PNG, WEBP, or PDF.");
            }
            if (file.getSize() > MAX_IMAGE_OR_DOC_BYTES) {
                throw new BadRequestException("Invoice file must be 10 MB or smaller.");
            }
        } else {
            if (!ALLOWED_IMAGE_MIME.contains(contentType)) {
                throw new BadRequestException("Photo attachments must be JPG, PNG, or WEBP.");
            }
            if (file.getSize() > MAX_IMAGE_OR_DOC_BYTES) {
                throw new BadRequestException("Image attachment must be 10 MB or smaller.");
            }
        }
    }

    private String sanitizeFilename(String raw) {
        String clean = StringUtils.cleanPath(raw == null ? "file" : raw);
        int idx = Math.max(clean.lastIndexOf('/'), clean.lastIndexOf('\\'));
        String base = idx >= 0 ? clean.substring(idx + 1) : clean;
        return base.replaceAll("[^A-Za-z0-9._-]", "_");
    }

    private String getExtension(String filename) {
        int dot = filename.lastIndexOf('.');
        return dot >= 0 && dot < filename.length() - 1 ? filename.substring(dot + 1).toLowerCase() : "";
    }

    public record StoredFileResult(
            String provider,
            String publicId,
            String url,
            String fileName,
            String contentType,
            long sizeBytes
    ) {}
}
