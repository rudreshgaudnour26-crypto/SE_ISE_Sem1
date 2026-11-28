package com.cabbooking.security;

import org.bouncycastle.crypto.generators.SCrypt;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;

@Service
public class PasswordHashService {

  private final PasswordEncoder passwordEncoder;

  public PasswordHashService(PasswordEncoder passwordEncoder) {
    this.passwordEncoder = passwordEncoder;
  }

  public String hashPassword(String rawPassword) {
    return passwordEncoder.encode(rawPassword);
  }

  public boolean verifyPassword(String rawPassword, String storedHash) {
    if (rawPassword == null || storedHash == null || storedHash.isBlank()) {
      return false;
    }

    if (storedHash.startsWith("$2a$") || storedHash.startsWith("$2b$") || storedHash.startsWith("$2y$")) {
      return passwordEncoder.matches(rawPassword, storedHash);
    }

    // Legacy Node.js crypto.scryptSync(password, saltHexString, 64) format: "<salt>:<derivedHex>"
    String[] parts = storedHash.split(":");
    if (parts.length != 2 || parts[0].isEmpty() || parts[1].isEmpty()) {
      return false;
    }

    try {
      byte[] expected = HexFormat.of().parseHex(parts[1]);
      byte[] derived = SCrypt.generate(
          rawPassword.getBytes(StandardCharsets.UTF_8),
          parts[0].getBytes(StandardCharsets.UTF_8),
          16384,
          8,
          1,
          expected.length
      );
      return MessageDigest.isEqual(derived, expected);
    } catch (IllegalArgumentException ex) {
      return false;
    }
  }
}
