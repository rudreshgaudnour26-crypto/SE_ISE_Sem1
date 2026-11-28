package com.cabbooking.security;

import com.cabbooking.dto.Dtos.UserDto;
import com.cabbooking.exception.AuthException;
import jakarta.servlet.http.HttpServletRequest;

public final class AuthContext {

  public static final String USER_ATTR = "triproute.authenticatedUser";

  private AuthContext() {}

  public static void setUser(HttpServletRequest request, UserDto user) {
    request.setAttribute(USER_ATTR, user);
  }

  public static UserDto requireUser(HttpServletRequest request) {
    Object attr = request.getAttribute(USER_ATTR);
    if (attr instanceof UserDto user) {
      return user;
    }
    throw new AuthException("Authentication required");
  }
}
