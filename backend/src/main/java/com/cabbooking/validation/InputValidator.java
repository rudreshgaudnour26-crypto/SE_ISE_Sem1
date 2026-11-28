package com.cabbooking.validation;

import com.cabbooking.exception.ValidationException;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

public final class InputValidator {

  public static final List<String> VEHICLE_TIERS = List.of(
      "Compact Hatch", "Executive Sedan", "SUV Cruiser", "Airport Shuttle"
  );
  public static final List<String> TRIP_STATUSES = List.of(
      "upcoming", "ongoing", "past", "cancelled"
  );
  public static final List<String> ITINERARY_CATEGORIES = List.of(
      "transit", "lodging", "activity", "checklist"
  );
  public static final List<String> EXPENSE_CATEGORIES = List.of(
      "Cab Fare", "Lodging", "Meals", "Tolls & Parking", "Misc"
  );

  private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
  private static final Pattern ISO_DATE_PATTERN = Pattern.compile("^\\d{4}-\\d{2}-\\d{2}$");

  private InputValidator() {}

  public static String requireNonEmptyString(Object value, String fieldName, int maxLength) {
    if (!(value instanceof String str)) {
      throw new ValidationException(fieldName + " must be a string");
    }
    String trimmed = str.trim();
    if (trimmed.isEmpty()) {
      throw new ValidationException(fieldName + " is required");
    }
    if (trimmed.length() > maxLength) {
      throw new ValidationException(fieldName + " must be at most " + maxLength + " characters");
    }
    return trimmed;
  }

  public static String optionalString(Object value, String fieldName, int maxLength) {
    if (value == null) {
      return "";
    }
    if (!(value instanceof String str)) {
      throw new ValidationException(fieldName + " must be a string");
    }
    String trimmed = str.trim();
    if (trimmed.length() > maxLength) {
      throw new ValidationException(fieldName + " must be at most " + maxLength + " characters");
    }
    return trimmed;
  }

  public static String requireEmail(Object value) {
    String email = requireNonEmptyString(value, "Email", 160).toLowerCase(Locale.ROOT);
    if (!EMAIL_PATTERN.matcher(email).matches()) {
      throw new ValidationException("Please enter a valid email address");
    }
    return email;
  }

  public static double requirePositiveNumber(Object value, String fieldName, boolean allowZero) {
    double parsed;
    if (value instanceof Number num) {
      parsed = num.doubleValue();
    } else if (value instanceof String str && !str.isBlank()) {
      try {
        parsed = Double.parseDouble(str.trim());
      } catch (NumberFormatException ex) {
        throw new ValidationException(fieldName + " must be a valid number");
      }
    } else {
      throw new ValidationException(fieldName + " must be a valid number");
    }

    if (!Double.isFinite(parsed)) {
      throw new ValidationException(fieldName + " must be a valid number");
    }
    if (allowZero ? parsed < 0 : parsed <= 0) {
      throw new ValidationException(
          allowZero ? fieldName + " cannot be negative" : fieldName + " must be greater than zero"
      );
    }
    return Math.round(parsed * 100.0) / 100.0;
  }

  public static int requirePositiveInteger(Object value, String fieldName, int max) {
    int parsed;
    if (value instanceof Integer i) {
      parsed = i;
    } else if (value instanceof Long l) {
      if (l < 1 || l > max) {
        throw new ValidationException(fieldName + " must be a whole number between 1 and " + max);
      }
      parsed = l.intValue();
    } else if (value instanceof Number num) {
      double d = num.doubleValue();
      if (!Double.isFinite(d) || d != Math.floor(d)) {
        throw new ValidationException(fieldName + " must be a whole number between 1 and " + max);
      }
      parsed = (int) d;
    } else if (value instanceof String str && !str.isBlank()) {
      try {
        parsed = Integer.parseInt(str.trim());
      } catch (NumberFormatException ex) {
        throw new ValidationException(fieldName + " must be a whole number between 1 and " + max);
      }
    } else {
      throw new ValidationException(fieldName + " must be a whole number between 1 and " + max);
    }

    if (parsed < 1 || parsed > max) {
      throw new ValidationException(fieldName + " must be a whole number between 1 and " + max);
    }
    return parsed;
  }

  public static String requireEnum(Object value, List<String> allowed, String fieldName) {
    if (!(value instanceof String str) || !allowed.contains(str)) {
      throw new ValidationException(fieldName + " must be one of: " + String.join(", ", allowed));
    }
    return str;
  }

  public static String requireIsoDate(Object value, String fieldName) {
    String str = requireNonEmptyString(value, fieldName, 32);
    if (!ISO_DATE_PATTERN.matcher(str).matches()) {
      throw new ValidationException(fieldName + " must be a valid YYYY-MM-DD date");
    }
    try {
      LocalDate.parse(str);
    } catch (DateTimeParseException ex) {
      throw new ValidationException(fieldName + " must be a valid YYYY-MM-DD date");
    }
    return str;
  }

  public static double roundTwo(double value) {
    return Math.round(value * 100.0) / 100.0;
  }
}
