package com.cabbooking.controller;

import com.cabbooking.dto.ApiEnvelope;
import com.cabbooking.dto.Dtos.AuditLogDto;
import com.cabbooking.dto.Dtos.DashboardSummaryDto;
import com.cabbooking.dto.Dtos.UserDto;
import com.cabbooking.security.AuthContext;
import com.cabbooking.security.RequireAuth;
import com.cabbooking.service.AuditService;
import com.cabbooking.service.ReportService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api")
@RequireAuth
public class ReportController {

  private final ReportService reportService;
  private final AuditService auditService;

  public ReportController(ReportService reportService, AuditService auditService) {
    this.reportService = reportService;
    this.auditService = auditService;
  }

  @GetMapping("/reports/summary")
  public ApiEnvelope<DashboardSummaryDto> summary(HttpServletRequest request) {
    UserDto actor = AuthContext.requireUser(request);
    return ApiEnvelope.ok(reportService.getDashboardSummary(actor));
  }

  @GetMapping("/reports/export.csv")
  public ResponseEntity<byte[]> exportCsv(HttpServletRequest request) {
    UserDto actor = AuthContext.requireUser(request);
    String csv = reportService.exportTripsCsv(actor);
    return ResponseEntity.ok()
        .header(HttpHeaders.CONTENT_TYPE, "text/csv; charset=utf-8")
        .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"triproute-trips-report.csv\"")
        .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
        .body(csv.getBytes(StandardCharsets.UTF_8));
  }

  @GetMapping("/audit-logs")
  public ApiEnvelope<List<AuditLogDto>> auditLogs(
      HttpServletRequest request,
      @RequestParam(defaultValue = "1") String page,
      @RequestParam(defaultValue = "12") String limit
  ) {
    UserDto actor = AuthContext.requireUser(request);
    int parsedPage = Math.max(1, parseIntOrDefault(page, 1));
    int parsedLimit = Math.min(50, Math.max(1, parseIntOrDefault(limit, 12)));
    AuditService.AuditListResult result = auditService.list(actor, parsedPage, parsedLimit);
    return ApiEnvelope.ok(result.data(), result.meta());
  }

  private static int parseIntOrDefault(String raw, int fallback) {
    try {
      int val = Integer.parseInt(raw);
      return val > 0 ? val : fallback;
    } catch (NumberFormatException ex) {
      return fallback;
    }
  }
}
