package com.cabbooking.service;

import com.cabbooking.config.AppProperties;
import com.cabbooking.dto.Dtos.AuthResponseDto;
import com.cabbooking.dto.Dtos.BootstrapStatusDto;
import com.cabbooking.dto.Dtos.UserDto;
import com.cabbooking.entity.UserAccount;
import com.cabbooking.exception.AuthException;
import com.cabbooking.exception.ConflictException;
import com.cabbooking.exception.ValidationException;
import com.cabbooking.repository.UserRepository;
import com.cabbooking.security.JwtService;
import com.cabbooking.security.PasswordHashService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.Base64;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class AuthService {

  private static final int MAX_AVATAR_BYTES = 2 * 1024 * 1024;
  private static final Pattern DATA_URL_PATTERN =
      Pattern.compile("^data:image/(?:png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$");

  private final UserRepository userRepository;
  private final PasswordHashService passwordHashService;
  private final JwtService jwtService;
  private final AuditService auditService;
  private final AppProperties appProperties;

  public AuthService(
      UserRepository userRepository,
      PasswordHashService passwordHashService,
      JwtService jwtService,
      AuditService auditService,
      AppProperties appProperties
  ) {
    this.userRepository = userRepository;
    this.passwordHashService = passwordHashService;
    this.jwtService = jwtService;
    this.auditService = auditService;
    this.appProperties = appProperties;
  }

  public BootstrapStatusDto getBootstrapStatus() {
    String envPasscode = appProperties.getAdminPasscode();
    return new BootstrapStatusDto(
        userRepository.existsByRole("admin"),
        envPasscode != null && !envPasscode.isBlank()
    );
  }

  @Transactional
  public AuthResponseDto register(
      String email,
      String password,
      String displayName,
      String phone,
      String preferredTier
  ) {
    if (password.length() < 8) {
      throw new ValidationException("Password must be at least 8 characters long");
    }
    String normalizedEmail = email.toLowerCase(Locale.ROOT);
    if (userRepository.findByEmailIgnoreCase(normalizedEmail).isPresent()) {
      throw new ConflictException("An account with this email already exists");
    }

    UserAccount account = new UserAccount();
    account.setId(UUID.randomUUID().toString());
    account.setEmail(normalizedEmail);
    account.setDisplayName(displayName);
    account.setPhone(phone);
    account.setPreferredTier(preferredTier);
    account.setAvatarPath("");
    account.setRole("traveler");
    account.setPasswordHash(passwordHashService.hashPassword(password));
    account.setDemo(false);
    account.setCreatedAt(Instant.now().toString());

    UserAccount saved = userRepository.save(account);
    UserDto dto = toDto(saved);
    auditService.log(dto, "register", "user", dto.id(), "Registered traveler account " + dto.email());
    return new AuthResponseDto(jwtService.signToken(dto), dto);
  }

  public AuthResponseDto login(String email, String password) {
    UserAccount account = userRepository.findByEmailIgnoreCase(email.toLowerCase(Locale.ROOT))
        .orElseThrow(() -> new AuthException("Invalid email or password"));

    if (!passwordHashService.verifyPassword(password, account.getPasswordHash())) {
      throw new AuthException("Invalid email or password");
    }

    UserDto dto = toDto(account);
    auditService.log(dto, "login", "user", dto.id(), "Signed in as " + dto.email());
    return new AuthResponseDto(jwtService.signToken(dto), dto);
  }

  @Transactional
  public AuthResponseDto bootstrapAdmin(
      String email,
      String password,
      String displayName,
      String passcode
  ) {
    String requiredPasscode = appProperties.getAdminPasscode();
    if (requiredPasscode != null && !requiredPasscode.isBlank()) {
      if (passcode == null || !passcode.equals(requiredPasscode)) {
        throw new AuthException("Invalid coordinator passcode");
      }
    } else if (userRepository.existsByRole("admin")) {
      throw new ConflictException("Coordinator admin account has already been claimed");
    }

    if (password.length() < 8) {
      throw new ValidationException("Password must be at least 8 characters long");
    }

    String normalizedEmail = email.toLowerCase(Locale.ROOT);
    if (userRepository.findByEmailIgnoreCase(normalizedEmail).isPresent()) {
      throw new ConflictException("An account with this email already exists");
    }

    UserAccount admin = new UserAccount();
    admin.setId(UUID.randomUUID().toString());
    admin.setEmail(normalizedEmail);
    admin.setDisplayName(displayName);
    admin.setPhone("");
    admin.setPreferredTier("Executive Sedan");
    admin.setAvatarPath("");
    admin.setRole("admin");
    admin.setPasswordHash(passwordHashService.hashPassword(password));
    admin.setDemo(false);
    admin.setCreatedAt(Instant.now().toString());

    UserAccount saved = userRepository.save(admin);
    UserDto dto = toDto(saved);
    auditService.log(dto, "bootstrap_admin", "user", dto.id(), "Claimed coordinator admin account " + dto.email());
    return new AuthResponseDto(jwtService.signToken(dto), dto);
  }

  public AuthResponseDto issueDemoSession() {
    UserAccount demo = userRepository.findByEmailIgnoreCase("traveler.demo@triproute.local")
        .orElseThrow(() -> new AuthException("Demo workspace has not been initialized"));
    UserDto dto = toDto(demo);
    return new AuthResponseDto(jwtService.signToken(dto), dto);
  }

  @Transactional
  public UserDto updateProfile(String userId, String displayName, String phone, String preferredTier) {
    UserAccount account = userRepository.findById(userId)
        .orElseThrow(() -> new AuthException("User account not found"));

    account.setDisplayName(displayName);
    account.setPhone(phone);
    account.setPreferredTier(preferredTier);
    UserAccount saved = userRepository.save(account);
    UserDto dto = toDto(saved);
    auditService.log(dto, "update", "user", dto.id(), "Updated traveler profile preferences");
    return dto;
  }

  @Transactional
  public UserDto saveAvatar(String userId, String dataUrl) {
    UserAccount account = userRepository.findById(userId)
        .orElseThrow(() -> new AuthException("User account not found"));

    Matcher matcher = DATA_URL_PATTERN.matcher(dataUrl.trim());
    if (!matcher.matches()) {
      throw new ValidationException("Please upload a valid PNG, JPEG, or WebP image");
    }

    byte[] buffer;
    try {
      buffer = Base64.getDecoder().decode(matcher.group(1));
    } catch (IllegalArgumentException ex) {
      throw new ValidationException("Please upload a valid PNG, JPEG, or WebP image");
    }

    if (buffer.length == 0 || buffer.length > MAX_AVATAR_BYTES) {
      throw new ValidationException("Profile photo must be under 2 MB");
    }

    String ext = detectImageExtension(buffer);
    if (ext == null) {
      throw new ValidationException("Unsupported image file format. Use PNG, JPEG, or WebP");
    }

    Path avatarDir = appProperties.resolveAvatarDir();
    try {
      Files.createDirectories(avatarDir);
      String filename = UUID.randomUUID() + ext;
      Path targetPath = avatarDir.resolve(filename).normalize();
      if (!targetPath.startsWith(avatarDir)) {
        throw new ValidationException("Invalid upload path");
      }
      Files.write(targetPath, buffer);
      deleteStoredAvatarFile(avatarDir, account.getAvatarPath());

      String publicPath = "/uploads/avatars/" + filename;
      account.setAvatarPath(publicPath);
      UserAccount saved = userRepository.save(account);
      UserDto dto = toDto(saved);
      auditService.log(dto, "update_avatar", "user", dto.id(), "Updated profile photo (" + publicPath + ")");
      return dto;
    } catch (IOException ex) {
      throw new IllegalStateException("Failed to store profile photo", ex);
    }
  }

  @Transactional
  public UserDto removeAvatar(String userId) {
    UserAccount account = userRepository.findById(userId)
        .orElseThrow(() -> new AuthException("User account not found"));

    deleteStoredAvatarFile(appProperties.resolveAvatarDir(), account.getAvatarPath());
    account.setAvatarPath("");
    UserAccount saved = userRepository.save(account);
    UserDto dto = toDto(saved);
    auditService.log(dto, "remove_avatar", "user", dto.id(), "Removed profile photo");
    return dto;
  }

  public static UserDto toDto(UserAccount account) {
    return new UserDto(
        account.getId(),
        account.getEmail(),
        account.getDisplayName(),
        account.getPhone() == null ? "" : account.getPhone(),
        account.getPreferredTier(),
        account.getAvatarPath() == null ? "" : account.getAvatarPath(),
        account.getRole(),
        account.isDemo(),
        account.getCreatedAt()
    );
  }

  private static String detectImageExtension(byte[] buffer) {
    if (buffer.length < 12) return null;
    if ((buffer[0] & 0xFF) == 0xFF && (buffer[1] & 0xFF) == 0xD8 && (buffer[2] & 0xFF) == 0xFF) {
      return ".jpg";
    }
    if ((buffer[0] & 0xFF) == 0x89 && buffer[1] == 0x50 && buffer[2] == 0x4E && buffer[3] == 0x47) {
      return ".png";
    }
    String riff = new String(buffer, 0, 4, StandardCharsets.US_ASCII);
    String webp = new String(buffer, 8, 4, StandardCharsets.US_ASCII);
    if ("RIFF".equals(riff) && "WEBP".equals(webp)) {
      return ".webp";
    }
    return null;
  }

  private static void deleteStoredAvatarFile(Path avatarDir, String avatarPath) {
    if (avatarPath == null || !avatarPath.startsWith("/uploads/avatars/")) {
      return;
    }
    String filename = Path.of(avatarPath).getFileName().toString();
    Path resolved = avatarDir.resolve(filename).normalize();
    if (!resolved.startsWith(avatarDir)) {
      return;
    }
    try {
      Files.deleteIfExists(resolved);
    } catch (IOException ignored) {
      // Non-fatal cleanup
    }
  }
}
