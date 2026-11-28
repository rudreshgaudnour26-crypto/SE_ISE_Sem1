package com.cabbooking;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import com.cabbooking.config.AppProperties;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

@SpringBootApplication
@EnableConfigurationProperties(AppProperties.class)
public class Application {

  public static void main(String[] args) {
    ensureDatabaseDirectory();
    SpringApplication.run(Application.class, args);
  }

  private static void ensureDatabaseDirectory() {
    try {
      String dbPathEnv = System.getenv("DATABASE_PATH");
      String effective = (dbPathEnv != null && !dbPathEnv.isBlank()) ? dbPathEnv : "./data/triproute.db";
      if (!":memory:".equals(effective)) {
        Path parent = Paths.get(effective).toAbsolutePath().normalize().getParent();
        if (parent != null) {
          Files.createDirectories(parent);
        }
      }
    } catch (Exception ignored) {
      // Handled downstream if storage is unwritable
    }
  }
}
