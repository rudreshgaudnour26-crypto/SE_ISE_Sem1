package com.cabbooking.security;

import com.cabbooking.dto.Dtos.UserDto;
import com.cabbooking.entity.UserAccount;
import com.cabbooking.exception.AuthException;
import com.cabbooking.exception.ForbiddenException;
import com.cabbooking.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;

import java.util.Arrays;

@Component
public class AuthInterceptor implements HandlerInterceptor {

  private final JwtService jwtService;
  private final UserRepository userRepository;

  public AuthInterceptor(JwtService jwtService, UserRepository userRepository) {
    this.jwtService = jwtService;
    this.userRepository = userRepository;
  }

  @Override
  public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
    if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
      return true;
    }
    if (!(handler instanceof HandlerMethod method)) {
      return true;
    }

    RequireRole requireRole = method.getMethodAnnotation(RequireRole.class);
    if (requireRole == null) {
      requireRole = method.getBeanType().getAnnotation(RequireRole.class);
    }

    RequireAuth requireAuth = method.getMethodAnnotation(RequireAuth.class);
    if (requireAuth == null) {
      requireAuth = method.getBeanType().getAnnotation(RequireAuth.class);
    }

    if (requireAuth == null && requireRole == null) {
      return true;
    }

    String header = request.getHeader("Authorization");
    if (header == null || !header.startsWith("Bearer ")) {
      throw new AuthException("Missing Bearer authorization token");
    }

    String token = header.substring("Bearer ".length()).trim();
    JwtService.TokenPayload payload = jwtService.verifyToken(token);
    UserAccount account = userRepository.findById(payload.sub())
        .orElseThrow(() -> new AuthException("Account no longer exists"));

    UserDto userDto = new UserDto(
        account.getId(),
        account.getEmail(),
        account.getDisplayName(),
        account.getPhone(),
        account.getPreferredTier(),
        account.getAvatarPath() == null ? "" : account.getAvatarPath(),
        account.getRole(),
        account.isDemo(),
        account.getCreatedAt()
    );
    AuthContext.setUser(request, userDto);

    if (requireRole != null) {
      boolean allowed = Arrays.asList(requireRole.value()).contains(userDto.role());
      if (!allowed) {
        throw new ForbiddenException("You do not have permission to perform this action");
      }
    }

    return true;
  }
}
