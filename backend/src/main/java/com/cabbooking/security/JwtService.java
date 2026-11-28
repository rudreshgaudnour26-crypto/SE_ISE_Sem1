package com.cabbooking.security;

import com.cabbooking.config.AppProperties;
import com.cabbooking.dto.Dtos.UserDto;
import com.cabbooking.exception.AuthException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class JwtService {

  private static final long TOKEN_TTL_SECONDS = 60L * 60L * 12L; // 12 hours
  private static final Base64.Encoder B64_URL_ENC = Base64.getUrlEncoder().withoutPadding();
  private static final Base64.Decoder B64_URL_DEC = Base64.getUrlDecoder();

  private final AppProperties appProperties;
  private final ObjectMapper objectMapper;
  private byte[] secretKeyBytes;

  public record TokenPayload(String sub, String email, String role, long exp) {}

  public JwtService(AppProperties appProperties, ObjectMapper objectMapper) {
    this.appProperties = appProperties;
    this.objectMapper = objectMapper;
  }

  @PostConstruct
  public void initSecret() {
    String configured = appProperties.getSessionSecret();
    if (configured != null && !configured.isBlank()) {
      this.secretKeyBytes = configured.getBytes(StandardCharsets.UTF_8);
    } else {
      byte[] random = new byte[32];
      new SecureRandom().nextBytes(random);
      this.secretKeyBytes = HexFormat.of().formatHex(random).getBytes(StandardCharsets.UTF_8);
    }
  }

  public String signToken(UserDto user) {
    try {
      String headerJson = objectMapper.writeValueAsString(Map.of("alg", "HS256", "typ", "JWT"));
      Map<String, Object> payloadMap = new LinkedHashMap<>();
      payloadMap.put("sub", user.id());
      payloadMap.put("email", user.email());
      payloadMap.put("role", user.role());
      payloadMap.put("exp", Instant.now().getEpochSecond() + TOKEN_TTL_SECONDS);
      String payloadJson = objectMapper.writeValueAsString(payloadMap);

      String encodedHeader = B64_URL_ENC.encodeToString(headerJson.getBytes(StandardCharsets.UTF_8));
      String encodedPayload = B64_URL_ENC.encodeToString(payloadJson.getBytes(StandardCharsets.UTF_8));
      String signingInput = encodedHeader + "." + encodedPayload;
      String sig = hmacSha256Url(signingInput);
      return signingInput + "." + sig;
    } catch (Exception ex) {
      throw new IllegalStateException("Failed to sign access token", ex);
    }
  }

  public TokenPayload verifyToken(String token) {
    if (token == null || token.isBlank()) {
      throw new AuthException("Invalid access token");
    }
    String[] parts = token.split("\\.");
    if (parts.length != 3) {
      throw new AuthException("Invalid access token");
    }

    String signingInput = parts[0] + "." + parts[1];
    String expectedSig = hmacSha256Url(signingInput);
    byte[] providedBytes = parts[2].getBytes(StandardCharsets.UTF_8);
    byte[] expectedBytes = expectedSig.getBytes(StandardCharsets.UTF_8);
    if (!MessageDigest.isEqual(providedBytes, expectedBytes)) {
      throw new AuthException("Invalid access token signature");
    }

    JsonNode node;
    try {
      byte[] decoded = B64_URL_DEC.decode(parts[1]);
      node = objectMapper.readTree(decoded);
    } catch (Exception ex) {
      throw new AuthException("Malformed access token");
    }

    String sub = node.path("sub").asText("");
    String email = node.path("email").asText("");
    String role = node.path("role").asText("");
    long exp = node.path("exp").asLong(0L);

    if (sub.isEmpty() || exp <= 0 || exp < Instant.now().getEpochSecond()) {
      throw new AuthException("Session expired, please sign in again");
    }

    return new TokenPayload(sub, email, role, exp);
  }

  private String hmacSha256Url(String data) {
    try {
      Mac mac = Mac.getInstance("HmacSHA256");
      mac.init(new SecretKeySpec(secretKeyBytes, "HmacSHA256"));
      byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
      return B64_URL_ENC.encodeToString(raw);
    } catch (Exception ex) {
      throw new IllegalStateException("HMAC-SHA256 calculation failed", ex);
    }
  }
}
