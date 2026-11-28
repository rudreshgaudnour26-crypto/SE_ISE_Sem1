package com.cabbooking.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "audit_logs")
public class AuditLog {

  @Id
  private String id;

  @Column(name = "actor_id", nullable = false)
  private String actorId;

  @Column(name = "actor_email", nullable = false)
  private String actorEmail;

  @Column(nullable = false)
  private String action;

  @Column(nullable = false)
  private String entity;

  @Column(name = "entity_id", nullable = false)
  private String entityId;

  @Column(nullable = false)
  private String summary;

  @Column(name = "created_at", nullable = false)
  private String createdAt;

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }

  public String getActorId() { return actorId; }
  public void setActorId(String actorId) { this.actorId = actorId; }

  public String getActorEmail() { return actorEmail; }
  public void setActorEmail(String actorEmail) { this.actorEmail = actorEmail; }

  public String getAction() { return action; }
  public void setAction(String action) { this.action = action; }

  public String getEntity() { return entity; }
  public void setEntity(String entity) { this.entity = entity; }

  public String getEntityId() { return entityId; }
  public void setEntityId(String entityId) { this.entityId = entityId; }

  public String getSummary() { return summary; }
  public void setSummary(String summary) { this.summary = summary; }

  public String getCreatedAt() { return createdAt; }
  public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
}
