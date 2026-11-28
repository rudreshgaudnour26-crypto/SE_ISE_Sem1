package com.cabbooking.controller;

import com.cabbooking.dto.ApiEnvelope;
import com.cabbooking.dto.Dtos.AuthResponseDto;
import com.cabbooking.dto.Dtos.BootstrapStatusDto;
import com.cabbooking.dto.Dtos.UserDto;
import com.cabbooking.security.AuthContext;
import com.cabbooking.security.RequireAuth;
import com.cabbooking.service.AuthService;
import com.cabbooking.validation.InputValidator;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

  private final AuthService authService;

  public AuthController(AuthService authService) {
    this.authService = authService;
  }

  @GetMapping("/bootstrap-status")
  public ApiEnvelope<BootstrapStatusDto> bootstrapStatus() {
    return ApiEnvelope.ok(authService.getBootstrapStatus());
  }

  @PostMapping("/register")
  public ResponseEntity<ApiEnvelope<AuthResponseDto>> register(@RequestBody(required = false) Map<String, Object> body) {
    Map<String, Object> safeBody = body != null ? body : Map.of();
    String email = InputValidator.requireEmail(safeBody.get("email"));
    String password = InputValidator.requireNonEmptyString(safeBody.get("password"), "Password", 128);
    String displayName = InputValidator.requireNonEmptyString(safeBody.get("displayName"), "Display name", 80);
    String phone = InputValidator.optionalString(safeBody.get("phone"), "Phone", 32);
    Object rawTier = safeBody.get("preferredTier");
    String preferredTier = rawTier != null
        ? InputValidator.requireEnum(rawTier, InputValidator.VEHICLE_TIERS, "Preferred tier")
        : "Executive Sedan";

    AuthResponseDto result = authService.register(email, password, displayName, phone, preferredTier);
    return ResponseEntity.status(HttpStatus.CREATED).body(ApiEnvelope.ok(result));
  }

  @PostMapping("/login")
  public ApiEnvelope<AuthResponseDto> login(@RequestBody(required = false) Map<String, Object> body) {
    Map<String, Object> safeBody = body != null ? body : Map.of();
    String email = InputValidator.requireEmail(safeBody.get("email"));
    String password = InputValidator.requireNonEmptyString(safeBody.get("password"), "Password", 128);
    return ApiEnvelope.ok(authService.login(email, password));
  }

  @PostMapping("/bootstrap-admin")
  public ResponseEntity<ApiEnvelope<AuthResponseDto>> bootstrapAdmin(@RequestBody(required = false) Map<String, Object> body) {
    Map<String, Object> safeBody = body != null ? body : Map.of();
    String email = InputValidator.requireEmail(safeBody.get("email"));
    String password = InputValidator.requireNonEmptyString(safeBody.get("password"), "Password", 128);
    String displayName = InputValidator.requireNonEmptyString(safeBody.get("displayName"), "Display name", 80);
    String passcode = InputValidator.optionalString(safeBody.get("passcode"), "Coordinator passcode", 128);

    AuthResponseDto result = authService.bootstrapAdmin(email, password, displayName, passcode);
    return ResponseEntity.status(HttpStatus.CREATED).body(ApiEnvelope.ok(result));
  }

  @PostMapping("/demo-session")
  public ApiEnvelope<AuthResponseDto> demoSession() {
    return ApiEnvelope.ok(authService.issueDemoSession());
  }

  @RequireAuth
  @GetMapping("/me")
  public ApiEnvelope<UserDto> me(HttpServletRequest request) {
    return ApiEnvelope.ok(AuthContext.requireUser(request));
  }

  @RequireAuth
  @PatchMapping("/profile")
  public ApiEnvelope<UserDto> updateProfile(
      HttpServletRequest request,
      @RequestBody(required = false) Map<String, Object> body
  ) {
    UserDto actor = AuthContext.requireUser(request);
    Map<String, Object> safeBody = body != null ? body : Map.of();
    String displayName = InputValidator.requireNonEmptyString(safeBody.get("displayName"), "Display name", 80);
    String phone = InputValidator.optionalString(safeBody.get("phone"), "Phone", 32);
    String preferredTier = InputValidator.requireEnum(
        safeBody.get("preferredTier"), InputValidator.VEHICLE_TIERS, "Preferred tier");

    return ApiEnvelope.ok(authService.updateProfile(actor.id(), displayName, phone, preferredTier));
  }

  @RequireAuth
  @PostMapping("/avatar")
  public ApiEnvelope<UserDto> uploadAvatar(
      HttpServletRequest request,
      @RequestBody(required = false) Map<String, Object> body
  ) {
    UserDto actor = AuthContext.requireUser(request);
    Map<String, Object> safeBody = body != null ? body : Map.of();
    String imageDataUrl = InputValidator.requireNonEmptyString(
        safeBody.get("imageDataUrl"), "Profile photo", 3 * 1024 * 1024);

    return ApiEnvelope.ok(authService.saveAvatar(actor.id(), imageDataUrl));
  }

  @RequireAuth
  @DeleteMapping("/avatar")
  public ApiEnvelope<UserDto> removeAvatar(HttpServletRequest request) {
    UserDto actor = AuthContext.requireUser(request);
    return ApiEnvelope.ok(authService.removeAvatar(actor.id()));
  }
}
