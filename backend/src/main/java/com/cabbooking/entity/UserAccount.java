package com.cabbooking.entity;

import com.cabbooking.config.BooleanIntegerConverter;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "users")
public class UserAccount {

  @Id
  private String id;

  @Column(nullable = false, unique = true)
  private String email;

  @Column(name = "display_name", nullable = false)
  private String displayName;

  @Column(nullable = false)
  private String phone = "";

  @Column(name = "preferred_tier", nullable = false)
  private String preferredTier = "Executive Sedan";

  @Column(name = "avatar_path", nullable = false)
  private String avatarPath = "";

  @Column(nullable = false)
  private String role = "traveler";

  @Column(name = "password_hash", nullable = false)
  private String passwordHash;

  @Convert(converter = BooleanIntegerConverter.class)
  @Column(name = "is_demo", nullable = false)
  private boolean demo = false;

  @Column(name = "created_at", nullable = false)
  private String createdAt;

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }

  public String getEmail() { return email; }
  public void setEmail(String email) { this.email = email; }

  public String getDisplayName() { return displayName; }
  public void setDisplayName(String displayName) { this.displayName = displayName; }

  public String getPhone() { return phone; }
  public void setPhone(String phone) { this.phone = phone; }

  public String getPreferredTier() { return preferredTier; }
  public void setPreferredTier(String preferredTier) { this.preferredTier = preferredTier; }

  public String getAvatarPath() { return avatarPath; }
  public void setAvatarPath(String avatarPath) { this.avatarPath = avatarPath; }

  public String getRole() { return role; }
  public void setRole(String role) { this.role = role; }

  public String getPasswordHash() { return passwordHash; }
  public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }

  public boolean isDemo() { return demo; }
  public void setDemo(boolean demo) { this.demo = demo; }

  public String getCreatedAt() { return createdAt; }
  public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
}
