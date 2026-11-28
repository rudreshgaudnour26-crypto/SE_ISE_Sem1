package com.cabbooking.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiEnvelope<T>(
    boolean success,
    T data,
    PaginationMeta meta,
    ApiError error
) {
  public static <T> ApiEnvelope<T> ok(T data) {
    return new ApiEnvelope<>(true, data, null, null);
  }

  public static <T> ApiEnvelope<T> ok(T data, PaginationMeta meta) {
    return new ApiEnvelope<>(true, data, meta, null);
  }

  public static ApiEnvelope<Void> error(String code, String message) {
    return new ApiEnvelope<>(false, null, null, new ApiError(code, message));
  }

  public record ApiError(String code, String message) {}

  public record PaginationMeta(int page, int limit, long total, int totalPages) {}
}
