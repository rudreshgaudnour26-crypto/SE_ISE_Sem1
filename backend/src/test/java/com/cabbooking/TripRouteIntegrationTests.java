package com.cabbooking;

import com.cabbooking.entity.UserAccount;
import com.cabbooking.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.HexFormat;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class TripRouteIntegrationTests {

  private static Path tempDir;
  private static String aliceToken;
  private static String bobToken;
  private static String adminToken;
  private static String createdTripId;
  private static String createdBookingId;
  private static String createdItineraryId;
  private static String createdExpenseId;

  @Autowired
  private MockMvc mockMvc;

  @Autowired
  private ObjectMapper objectMapper;

  @Autowired
  private UserRepository userRepository;

  @DynamicPropertySource
  static void configureTestDatabase(DynamicPropertyRegistry registry) throws Exception {
    tempDir = Files.createTempDirectory("triproute-it-");
    Path dbFile = tempDir.resolve("test.db");
    registry.add("DATABASE_PATH", dbFile::toString);
    registry.add("app.database-path", dbFile::toString);
    registry.add("app.skip-seed", () -> "false");
    registry.add("app.session-secret", () -> "integration-test-secret-32-chars-min");
  }

  @Test
  @Order(1)
  void fail01_rejectsUnauthenticatedAccess() throws Exception {
    MvcResult res = mockMvc.perform(get("/api/trips"))
        .andExpect(status().isUnauthorized())
        .andReturn();

    JsonNode json = objectMapper.readTree(res.getResponse().getContentAsString());
    assertThat(json.path("success").asBoolean()).isFalse();
    assertThat(json.path("error").path("code").asText()).isEqualTo("UNAUTHORIZED");
  }

  @Test
  @Order(2)
  void norm00_healthAndDemoSessionWorkWithSeededWorkspace() throws Exception {
    mockMvc.perform(get("/api/health"))
        .andExpect(status().isOk());

    MvcResult demoRes = mockMvc.perform(post("/api/auth/demo-session"))
        .andExpect(status().isOk())
        .andReturn();
    JsonNode demoJson = objectMapper.readTree(demoRes.getResponse().getContentAsString());
    assertThat(demoJson.path("success").asBoolean()).isTrue();
    String demoToken = demoJson.path("data").path("accessToken").asText();
    assertThat(demoToken).isNotBlank();

    MvcResult summaryRes = mockMvc.perform(get("/api/reports/summary")
            .header("Authorization", "Bearer " + demoToken))
        .andExpect(status().isOk())
        .andReturn();
    JsonNode summary = objectMapper.readTree(summaryRes.getResponse().getContentAsString()).path("data");
    assertThat(summary.path("tripsCount").asInt()).isEqualTo(4);
    assertThat(summary.path("availableCabSlots").asInt()).isEqualTo(5);
  }

  @Test
  @Order(3)
  void norm01_registersNewTravelerWithBcryptAndVerifiesLogin() throws Exception {
    String body = """
        {
          "email": "alice@example.com",
          "password": "StrongPassword123",
          "displayName": "Alice Verma",
          "phone": "+91 98000 11223",
          "preferredTier": "Executive Sedan"
        }
        """;
    MvcResult res = mockMvc.perform(post("/api/auth/register")
            .contentType(MediaType.APPLICATION_JSON)
            .content(body))
        .andExpect(status().isCreated())
        .andReturn();

    JsonNode json = objectMapper.readTree(res.getResponse().getContentAsString());
    assertThat(json.path("success").asBoolean()).isTrue();
    assertThat(json.path("data").path("accessToken").asText()).isNotBlank();
    assertThat(json.path("data").path("user").has("passwordHash")).isFalse();
    aliceToken = json.path("data").path("accessToken").asText();

    // Verify login works with newly hashed password
    String loginBody = """
        { "email": "alice@example.com", "password": "StrongPassword123" }
        """;
    mockMvc.perform(post("/api/auth/login")
            .contentType(MediaType.APPLICATION_JSON)
            .content(loginBody))
        .andExpect(status().isOk());
  }

  @Test
  @Order(4)
  void compat01_verifiesLegacyNodeScryptPasswordHashes() throws Exception {
    // Generate an authentic Node.js crypto.scryptSync(password, saltHex, 64) record using BouncyCastle
    String saltHex = "0123456789abcdef0123456789abcdef";
    byte[] derived = org.bouncycastle.crypto.generators.SCrypt.generate(
        "LegacyNodePass99!".getBytes(StandardCharsets.UTF_8),
        saltHex.getBytes(StandardCharsets.UTF_8),
        16384, 8, 1, 64
    );
    UserAccount legacyUser = new UserAccount();
    legacyUser.setId(UUID.randomUUID().toString());
    legacyUser.setEmail("legacy.user@example.com");
    legacyUser.setDisplayName("Legacy Traveler");
    legacyUser.setPhone("");
    legacyUser.setPreferredTier("Executive Sedan");
    legacyUser.setAvatarPath("");
    legacyUser.setRole("traveler");
    legacyUser.setPasswordHash(saltHex + ":" + HexFormat.of().formatHex(derived));
    legacyUser.setDemo(false);
    legacyUser.setCreatedAt(Instant.now().toString());
    userRepository.save(legacyUser);

    String loginBody = """
        { "email": "legacy.user@example.com", "password": "LegacyNodePass99!" }
        """;
    MvcResult res = mockMvc.perform(post("/api/auth/login")
            .contentType(MediaType.APPLICATION_JSON)
            .content(loginBody))
        .andExpect(status().isOk())
        .andReturn();

    JsonNode json = objectMapper.readTree(res.getResponse().getContentAsString());
    assertThat(json.path("data").path("user").path("email").asText()).isEqualTo("legacy.user@example.com");
  }

  @Test
  @Order(5)
  void edge01_rejectsDuplicateEmailWithConflict() throws Exception {
    String body = """
        {
          "email": "alice@example.com",
          "password": "StrongPassword123",
          "displayName": "Alice Duplicate"
        }
        """;
    mockMvc.perform(post("/api/auth/register")
            .contentType(MediaType.APPLICATION_JSON)
            .content(body))
        .andExpect(status().isConflict());
  }

  @Test
  @Order(6)
  void fail02_rejectsTripWhenEndDateEarlierThanStartDate() throws Exception {
    String body = """
        {
          "title": "Invalid Date Trip",
          "origin": "Mumbai",
          "destination": "Surat",
          "startDate": "2026-12-15",
          "endDate": "2026-12-10",
          "budgetLimit": 300
        }
        """;
    MvcResult res = mockMvc.perform(post("/api/trips")
            .header("Authorization", "Bearer " + aliceToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content(body))
        .andExpect(status().isBadRequest())
        .andReturn();

    JsonNode json = objectMapper.readTree(res.getResponse().getContentAsString());
    assertThat(json.path("error").path("message").asText()).containsIgnoringCase("end date");
  }

  @Test
  @Order(7)
  void norm02_createsTripItineraryExpenseAndAggregatesMetrics() throws Exception {
    String tripBody = """
        {
          "title": "Hyderabad Architecture Conference",
          "origin": "Mumbai",
          "destination": "Hyderabad",
          "startDate": "2026-12-10",
          "endDate": "2026-12-12",
          "status": "upcoming",
          "budgetLimit": 250,
          "notes": "Speaker travel"
        }
        """;
    MvcResult tripRes = mockMvc.perform(post("/api/trips")
            .header("Authorization", "Bearer " + aliceToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content(tripBody))
        .andExpect(status().isCreated())
        .andReturn();
    createdTripId = objectMapper.readTree(tripRes.getResponse().getContentAsString())
        .path("data").path("id").asText();

    String itinBody = """
        {
          "dayNumber": 1,
          "title": "Pickup boarding pass",
          "scheduledTime": "06:00",
          "location": "Home",
          "category": "checklist"
        }
        """;
    MvcResult itinRes = mockMvc.perform(post("/api/trips/" + createdTripId + "/itinerary")
            .header("Authorization", "Bearer " + aliceToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content(itinBody))
        .andExpect(status().isCreated())
        .andReturn();
    createdItineraryId = objectMapper.readTree(itinRes.getResponse().getContentAsString())
        .path("data").path("id").asText();

    MvcResult toggleRes = mockMvc.perform(patch("/api/itinerary/" + createdItineraryId)
            .header("Authorization", "Bearer " + aliceToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"isCompleted": true}
                """))
        .andExpect(status().isOk())
        .andReturn();
    JsonNode toggled = objectMapper.readTree(toggleRes.getResponse().getContentAsString()).path("data");
    assertThat(toggled.path("isCompleted").asBoolean()).isTrue();

    String expBody = """
        {
          "title": "Hotel Deposit",
          "category": "Lodging",
          "amount": 120,
          "expenseDate": "2026-12-10"
        }
        """;
    MvcResult expRes = mockMvc.perform(post("/api/trips/" + createdTripId + "/expenses")
            .header("Authorization", "Bearer " + aliceToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content(expBody))
        .andExpect(status().isCreated())
        .andReturn();
    createdExpenseId = objectMapper.readTree(expRes.getResponse().getContentAsString())
        .path("data").path("id").asText();

    MvcResult detailRes = mockMvc.perform(get("/api/trips/" + createdTripId)
            .header("Authorization", "Bearer " + aliceToken))
        .andExpect(status().isOk())
        .andReturn();
    JsonNode detail = objectMapper.readTree(detailRes.getResponse().getContentAsString()).path("data");
    assertThat(detail.path("totalSpent").asDouble()).isEqualTo(120.0);
    assertThat(detail.path("checklistDone").asInt()).isEqualTo(1);
    assertThat(detail.path("checklistTotal").asInt()).isEqualTo(1);
  }

  @Test
  @Order(8)
  void norm03_edge02_booksCabSlotAtomicallyAndBlocksOverCapacity() throws Exception {
    MvcResult slotsRes = mockMvc.perform(get("/api/cab-slots")
            .header("Authorization", "Bearer " + aliceToken))
        .andExpect(status().isOk())
        .andReturn();
    JsonNode slots = objectMapper.readTree(slotsRes.getResponse().getContentAsString()).path("data");
    JsonNode compactSlot = null;
    for (JsonNode s : slots) {
      if ("SLOT-C04".equals(s.path("slotCode").asText())) {
        compactSlot = s;
        break;
      }
    }
    assertThat(compactSlot).isNotNull();
    String slotId = compactSlot.path("id").asText();
    double baseFare = compactSlot.path("baseFare").asDouble();

    String bookBody = """
        {
          "tripId": "%s",
          "cabSlotId": "%s",
          "pickupLocation": "Rajiv Gandhi Airport",
          "dropoffLocation": "HITEC City Convention",
          "pickupTime": "2026-12-10 09:00",
          "seatsReserved": 2
        }
        """.formatted(createdTripId, slotId);

    MvcResult bookRes = mockMvc.perform(post("/api/bookings")
            .header("Authorization", "Bearer " + aliceToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content(bookBody))
        .andExpect(status().isCreated())
        .andReturn();
    JsonNode booked = objectMapper.readTree(bookRes.getResponse().getContentAsString()).path("data");
    createdBookingId = booked.path("id").asText();
    assertThat(booked.path("fareAmount").asDouble()).isEqualTo(baseFare * 2);

    String overBody = """
        {
          "tripId": "%s",
          "cabSlotId": "%s",
          "pickupLocation": "Airport",
          "dropoffLocation": "Downtown",
          "pickupTime": "2026-12-10 10:00",
          "seatsReserved": 2
        }
        """.formatted(createdTripId, slotId);
    mockMvc.perform(post("/api/bookings")
            .header("Authorization", "Bearer " + aliceToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content(overBody))
        .andExpect(status().isConflict());
  }

  @Test
  @Order(9)
  void fail03_preventsCrossUserIdorAndNonAdminSlotCreation() throws Exception {
    String bobBody = """
        {
          "email": "bob@example.com",
          "password": "AnotherPassword123",
          "displayName": "Bob Patel"
        }
        """;
    MvcResult bobRes = mockMvc.perform(post("/api/auth/register")
            .contentType(MediaType.APPLICATION_JSON)
            .content(bobBody))
        .andExpect(status().isCreated())
        .andReturn();
    bobToken = objectMapper.readTree(bobRes.getResponse().getContentAsString())
        .path("data").path("accessToken").asText();

    mockMvc.perform(get("/api/trips/" + createdTripId)
            .header("Authorization", "Bearer " + bobToken))
        .andExpect(status().isForbidden());

    mockMvc.perform(post("/api/bookings/" + createdBookingId + "/cancel")
            .header("Authorization", "Bearer " + bobToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"reason": "Unauthorized attempt"}
                """))
        .andExpect(status().isForbidden());

    // Non-admin cannot create cab slot
    mockMvc.perform(post("/api/cab-slots")
            .header("Authorization", "Bearer " + bobToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {
                  "slotCode": "SLOT-Z99",
                  "vehicleName": "Maruti Dzire",
                  "vehicleTier": "Executive Sedan",
                  "driverName": "Raju",
                  "routeZone": "City",
                  "departureWindow": "08:00 - 10:00",
                  "capacity": 4,
                  "baseFare": 900
                }
                """))
        .andExpect(status().isForbidden());
  }

  @Test
  @Order(10)
  void norm04_edge03_reschedulesAndCancelsBookingWith85PercentRefund() throws Exception {
    MvcResult slotsRes = mockMvc.perform(get("/api/cab-slots")
            .header("Authorization", "Bearer " + aliceToken))
        .andExpect(status().isOk())
        .andReturn();
    JsonNode slots = objectMapper.readTree(slotsRes.getResponse().getContentAsString()).path("data");
    JsonNode sedanSlot = null;
    for (JsonNode s : slots) {
      if ("SLOT-S05".equals(s.path("slotCode").asText())) {
        sedanSlot = s;
        break;
      }
    }
    assertThat(sedanSlot).isNotNull();

    String reschedBody = """
        {
          "cabSlotId": "%s",
          "pickupTime": "2026-12-10 18:30"
        }
        """.formatted(sedanSlot.path("id").asText());
    MvcResult reschedRes = mockMvc.perform(patch("/api/bookings/" + createdBookingId + "/reschedule")
            .header("Authorization", "Bearer " + aliceToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content(reschedBody))
        .andExpect(status().isOk())
        .andReturn();
    assertThat(objectMapper.readTree(reschedRes.getResponse().getContentAsString())
        .path("data").path("bookingStatus").asText()).isEqualTo("rescheduled");

    MvcResult cancelRes = mockMvc.perform(post("/api/bookings/" + createdBookingId + "/cancel")
            .header("Authorization", "Bearer " + aliceToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"reason": "Conference moved to virtual format"}
                """))
        .andExpect(status().isOk())
        .andReturn();
    JsonNode cancelled = objectMapper.readTree(cancelRes.getResponse().getContentAsString()).path("data");
    assertThat(cancelled.path("bookingStatus").asText()).isEqualTo("cancelled");
    assertThat(cancelled.path("paymentStatus").asText()).isEqualTo("refunded");
    double expectedRefund = Math.round(sedanSlot.path("baseFare").asDouble() * 2 * 0.85 * 100.0) / 100.0;
    assertThat(cancelled.path("refundAmount").asDouble()).isEqualTo(expectedRefund);

    mockMvc.perform(post("/api/bookings/" + createdBookingId + "/cancel")
            .header("Authorization", "Bearer " + aliceToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"reason": "Duplicate cancel"}
                """))
        .andExpect(status().isConflict());
  }

  @Test
  @Order(11)
  void norm05_exportsFormulaSafeCsvAndRecordsActorAuditLogs() throws Exception {
    // Add formula-prefixed trip to verify CSV injection neutralization
    mockMvc.perform(post("/api/trips")
            .header("Authorization", "Bearer " + aliceToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {
                  "title": "=CMD('calc')",
                  "origin": "Mumbai",
                  "destination": "Pune",
                  "startDate": "2026-12-18",
                  "endDate": "2026-12-19",
                  "budgetLimit": 5000
                }
                """))
        .andExpect(status().isCreated());

    MvcResult csvRes = mockMvc.perform(get("/api/reports/export.csv")
            .header("Authorization", "Bearer " + aliceToken))
        .andExpect(status().isOk())
        .andExpect(header().string("Content-Type", org.hamcrest.Matchers.containsString("text/csv")))
        .andReturn();
    String csvText = csvRes.getResponse().getContentAsString();
    assertThat(csvText).contains("Hyderabad Architecture Conference");
    assertThat(csvText).contains("\"'=CMD('calc')\"");

    MvcResult auditRes = mockMvc.perform(get("/api/audit-logs")
            .header("Authorization", "Bearer " + aliceToken))
        .andExpect(status().isOk())
        .andReturn();
    JsonNode auditJson = objectMapper.readTree(auditRes.getResponse().getContentAsString());
    assertThat(auditJson.path("data").size()).isGreaterThan(0);
    for (JsonNode entry : auditJson.path("data")) {
      assertThat(entry.path("actorEmail").asText()).isEqualTo("alice@example.com");
    }
  }

  @Test
  @Order(12)
  void norm06_fail04_uploadsValidPngAvatarRejectsSpoofedBytesAndRemovesAvatar() throws Exception {
    mockMvc.perform(post("/api/auth/avatar")
            .header("Authorization", "Bearer " + aliceToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"imageDataUrl": "data:image/png;base64,bm90LWEtcG5nLWZpbGU="}
                """))
        .andExpect(status().isBadRequest());

    String validPng = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
    MvcResult uploadRes = mockMvc.perform(post("/api/auth/avatar")
            .header("Authorization", "Bearer " + aliceToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"imageDataUrl": "%s"}
                """.formatted(validPng)))
        .andExpect(status().isOk())
        .andReturn();
    String avatarPath = objectMapper.readTree(uploadRes.getResponse().getContentAsString())
        .path("data").path("avatarPath").asText();
    assertThat(avatarPath).matches("^/uploads/avatars/.+\\.png$");

    MvcResult removeRes = mockMvc.perform(delete("/api/auth/avatar")
            .header("Authorization", "Bearer " + aliceToken))
        .andExpect(status().isOk())
        .andReturn();
    assertThat(objectMapper.readTree(removeRes.getResponse().getContentAsString())
        .path("data").path("avatarPath").asText()).isEmpty();
  }

  @Test
  @Order(13)
  void norm07_adminBootstrapAndCabSlotCreationAndCleanup() throws Exception {
    MvcResult bootRes = mockMvc.perform(post("/api/auth/bootstrap-admin")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {
                  "email": "coordinator@triproute.local",
                  "password": "AdminPassword123!",
                  "displayName": "Fleet Coordinator"
                }
                """))
        .andExpect(status().isCreated())
        .andReturn();
    adminToken = objectMapper.readTree(bootRes.getResponse().getContentAsString())
        .path("data").path("accessToken").asText();

    // Second unpasscoded admin bootstrap must be rejected with 409
    mockMvc.perform(post("/api/auth/bootstrap-admin")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {
                  "email": "second.admin@triproute.local",
                  "password": "AdminPassword123!",
                  "displayName": "Second Admin"
                }
                """))
        .andExpect(status().isConflict());

    // Admin can add a new cab slot
    mockMvc.perform(post("/api/cab-slots")
            .header("Authorization", "Bearer " + adminToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {
                  "slotCode": "SLOT-N99",
                  "vehicleName": "Tata Nexon EV",
                  "vehicleTier": "Executive Sedan",
                  "driverName": "Prakash Shetty",
                  "routeZone": "University Tech Corridor",
                  "departureWindow": "07:00 - 11:00",
                  "capacity": 4,
                  "baseFare": 1250
                }
                """))
        .andExpect(status().isCreated());

    // Delete expense & itinerary & trip cleanly
    mockMvc.perform(delete("/api/expenses/" + createdExpenseId)
            .header("Authorization", "Bearer " + aliceToken))
        .andExpect(status().isOk());

    mockMvc.perform(delete("/api/itinerary/" + createdItineraryId)
            .header("Authorization", "Bearer " + aliceToken))
        .andExpect(status().isOk());

    mockMvc.perform(delete("/api/trips/" + createdTripId)
            .header("Authorization", "Bearer " + aliceToken))
        .andExpect(status().isOk());
  }
}
