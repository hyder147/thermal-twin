package com.thermaltwin;

import io.jsonwebtoken.Claims;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class HomeController {
    private final JdbcTemplate jdbc;
    private final JwtService jwt;
    public HomeController(JdbcTemplate jdbc, JwtService jwt) { this.jdbc = jdbc; this.jwt = jwt; }

    public record HomeRequest(String name, String city, double solarKw, int acCount,
        double homeSizeSqFt, double peakRate, double offPeakRate, double exportRate) {}
    public record BillCheckRequest(String homeId, double predictedRs, double actualRs) {}

    private UUID userId(String auth) {
        if (auth == null || !auth.startsWith("Bearer ")) return null;
        try {
            Claims c = jwt.parse(auth.substring(7));
            return UUID.fromString(String.valueOf(c.get("uid")));
        } catch (Exception e) { return null; }
    }

    @PostMapping("/homes")
    public ResponseEntity<Map<String, Object>> create(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @RequestBody HomeRequest r) {
        UUID uid = userId(auth);
        if (uid == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Login required"));
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO homes(id,owner_id,name,city,solar_kw,ac_count,home_size_sqft,peak_rate,off_peak_rate,export_rate) VALUES (?,?,?,?,?,?,?,?,?,?)",
            id, uid, r.name(), r.city(), r.solarKw(), r.acCount(), r.homeSizeSqFt(),
            r.peakRate(), r.offPeakRate(), r.exportRate());
        return ResponseEntity.ok(Map.of("id", id.toString(), "name", r.name(), "saved", true));
    }

    @GetMapping("/homes")
    public ResponseEntity<List<Map<String, Object>>> list(
            @RequestHeader(value = "Authorization", required = false) String auth) {
        UUID uid = userId(auth);
        if (uid == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(List.of());
        return ResponseEntity.ok(jdbc.queryForList(
            "SELECT id::text,name,city,solar_kw,ac_count,home_size_sqft,calibration_factor,created_at::text FROM homes WHERE owner_id=? ORDER BY created_at DESC", uid));
    }

    @PostMapping("/bill-check")
    public ResponseEntity<Map<String, Object>> billCheck(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @RequestBody BillCheckRequest r) {
        UUID uid = userId(auth);
        if (uid == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Login required"));
        Integer owned = jdbc.queryForObject(
            "SELECT COUNT(*) FROM homes WHERE id=?::uuid AND owner_id=?", Integer.class, r.homeId(), uid);
        if (owned == null || owned == 0)
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Home not found for your account"));
        double accuracy = 100 - Math.abs(r.predictedRs() - r.actualRs()) / r.actualRs() * 100;
        double factor = r.actualRs() / r.predictedRs();
        jdbc.update("INSERT INTO bill_checks(home_id,predicted_rs,actual_rs,accuracy_percent) VALUES (?::uuid,?,?,?)",
            r.homeId(), r.predictedRs(), r.actualRs(), accuracy);
        jdbc.update("UPDATE homes SET calibration_factor=? WHERE id=?::uuid", factor, r.homeId());
        return ResponseEntity.ok(Map.of("accuracyPercent", Math.round(accuracy * 100.0) / 100.0,
                      "calibrationFactor", Math.round(factor * 1000.0) / 1000.0,
                      "message", "Twin learned from your real bill. Next prediction will be closer."));
    }
}
