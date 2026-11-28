package com.cabbooking.config;

import com.cabbooking.security.AuthInterceptor;
import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

@Configuration
public class WebConfig implements WebMvcConfigurer {

  private final AppProperties appProperties;
  private final AuthInterceptor authInterceptor;

  public WebConfig(AppProperties appProperties, AuthInterceptor authInterceptor) {
    this.appProperties = appProperties;
    this.authInterceptor = authInterceptor;
  }

  @Bean
  public PasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder(10);
  }

  @Override
  public void addInterceptors(InterceptorRegistry registry) {
    registry.addInterceptor(authInterceptor).addPathPatterns("/api/**");
  }

  @Override
  public void addCorsMappings(CorsRegistry registry) {
    List<String> origins = appProperties.getAllowedOriginsList();
    registry.addMapping("/api/**")
        .allowedOrigins(origins.toArray(String[]::new))
        .allowedMethods("GET", "POST", "PATCH", "DELETE", "OPTIONS")
        .allowedHeaders("Content-Type", "Authorization")
        .maxAge(3600);
  }

  @Override
  public void addResourceHandlers(ResourceHandlerRegistry registry) {
    Path avatarDir = appProperties.resolveAvatarDir();
    try {
      Files.createDirectories(avatarDir);
    } catch (IOException ignored) {
      // Directory creation retried on upload
    }
    String location = avatarDir.toUri().toString();
    if (!location.endsWith("/")) {
      location = location + "/";
    }
    registry.addResourceHandler("/uploads/avatars/**")
        .addResourceLocations(location);
  }

  @Bean
  public FilterRegistrationBean<Filter> avatarSecurityHeaderFilter() {
    FilterRegistrationBean<Filter> bean = new FilterRegistrationBean<>();
    bean.setFilter(new Filter() {
      @Override
      public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
          throws IOException, ServletException {
        if (request instanceof HttpServletRequest req && response instanceof HttpServletResponse res) {
          if (req.getRequestURI() != null && req.getRequestURI().startsWith("/uploads/avatars/")) {
            res.setHeader("X-Content-Type-Options", "nosniff");
          }
        }
        chain.doFilter(request, response);
      }
    });
    bean.addUrlPatterns("/uploads/avatars/*");
    return bean;
  }
}
