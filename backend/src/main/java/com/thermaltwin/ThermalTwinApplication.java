package com.thermaltwin;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@SpringBootApplication
@RestController
public class ThermalTwinApplication {
    public static void main(String[] args) {
        SpringApplication.run(ThermalTwinApplication.class, args);
    }
    @GetMapping("/api/health")
    public String health() { return "Thermal Twin backend is alive"; }
}
