package com.cabbooking.service;

import com.cabbooking.dto.ApiEnvelope.PaginationMeta;
import com.cabbooking.dto.Dtos.AuditLogDto;
import com.cabbooking.dto.Dtos.UserDto;
import com.cabbooking.entity.AuditLog;
import com.cabbooking.repository.AuditLogRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class AuditService {

  private final AuditLogRepository auditLogRepository;

  public AuditService(AuditLogRepository auditLogRepository) {
    this.auditLogRepository = auditLogRepository;
  }

  public record AuditListResult(List<AuditLogDto> data, PaginationMeta meta) {}

  public void log(UserDto actor, String action, String entity, String entityId, String summary) {
    AuditLog entry = new AuditLog();
    entry.setId(UUID.randomUUID().toString());
    entry.setActorId(actor.id());
    entry.setActorEmail(actor.email());
    entry.setAction(action);
    entry.setEntity(entity);
    entry.setEntityId(entityId);
    entry.setSummary(summary);
    entry.setCreatedAt(Instant.now().toString());
    auditLogRepository.save(entry);
  }

  public AuditListResult list(UserDto actor, int page, int limit) {
    int safePage = Math.max(1, page);
    int safeLimit = Math.min(50, Math.max(1, limit));
    PageRequest pageable = PageRequest.of(safePage - 1, safeLimit);

    Page<AuditLog> result = "admin".equals(actor.role())
        ? auditLogRepository.findAllByOrderByCreatedAtDesc(pageable)
        : auditLogRepository.findByActorIdOrderByCreatedAtDesc(actor.id(), pageable);

    List<AuditLogDto> items = result.getContent().stream()
        .map(row -> new AuditLogDto(
            row.getId(),
            row.getActorId(),
            row.getActorEmail(),
            row.getAction(),
            row.getEntity(),
            row.getEntityId(),
            row.getSummary(),
            row.getCreatedAt()
        ))
        .toList();

    long total = result.getTotalElements();
    int totalPages = Math.max(1, (int) Math.ceil((double) total / safeLimit));
    return new AuditListResult(items, new PaginationMeta(safePage, safeLimit, total, totalPages));
  }
}
