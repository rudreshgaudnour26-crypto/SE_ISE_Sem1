package com.cabbooking.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Arrays;
import java.util.List;

@ConfigurationProperties(prefix = "app")
public class AppProperties {

  private String databasePath = "./data/triproute.db";
  private String sessionSecret = "";
  private String adminPasscode = "";
  private String allowedOrigin = "http://localhost:3000";
  private boolean skipSeed = false;

  public String getDatabasePath() {
    return databasePath;
  }

  public void setDatabasePath(String databasePath) {
    this.databasePath = databasePath;
  }

  public String getSessionSecret() {
    return sessionSecret;
  }

  public void setSessionSecret(String sessionSecret) {
    this.sessionSecret = sessionSecret;
  }

  public String getAdminPasscode() {
    return adminPasscode;
  }

  public void setAdminPasscode(String adminPasscode) {
    this.adminPasscode = adminPasscode;
  }

  public String getAllowedOrigin() {
    return allowedOrigin;
  }

  public void setAllowedOrigin(String allowedOrigin) {
    this.allowedOrigin = allowedOrigin;
  }

  public boolean isSkipSeed() {
    return skipSeed;
  }

  public void setSkipSeed(boolean skipSeed) {
    this.skipSeed = skipSeed;
  }

  public Path resolveAvatarDir() {
    Path dbAbs = Paths.get(databasePath).toAbsolutePath().normalize();
    Path baseDir = dbAbs.getParent() != null ? dbAbs.getParent() : Paths.get("").toAbsolutePath().normalize();
    return baseDir.resolve("uploads").resolve("avatars").normalize();
  }

  public List<String> getAllowedOriginsList() {
    return Arrays.stream(allowedOrigin.split(","))
        .map(String::trim)
        .filter(s -> !s.isEmpty())
        .toList();
  }
}
