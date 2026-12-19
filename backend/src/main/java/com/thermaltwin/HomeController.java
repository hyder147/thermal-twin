package com.thermaltwin;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class HomeController {
    private final JdbcTemplate jdbc;
    public HomeController(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public record HomeRequest(String name, String city, double solarKw, int acCount,
        double homeSizeSqFt, double peakRate, double offPeakRate, double exportRate) {}
    public record BillCheckRequest(String homeId, double predictedRs, double actualRs) {}

    @PostMapping("/homes")
    public Map<String, Object> create(@RequestBody HomeRequest r) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO homes(id,name,city,solar_kw,ac_count,home_size_sqft,peak_rate,off_peak_rate,export_rate) VALUES (?,?,?,?,?,?,?,?,?)",
            id, r.name(), r.city(), r.solarKw(), r.acCount(), r.homeSizeSqFt(),
            r.peakRate(), r.offPeakRate(), r.exportRate());
        return Map.of("id", id.toString(), "name", r.name(), "saved", true);
    }

    @GetMapping("/homes")
    public List<Map<String, Object>> list() {
        return jdbc.queryForList("SELECT id::text,name,city,solar_kw,ac_count,home_size_sqft,calibration_factor,created_at::text FROM homes ORDER BY created_at DESC");
    }

    @PostMapping("/bill-check")
    public Map<String, Object> billCheck(@RequestBody BillCheckRequest r) {
        double accuracy = 100 - Math.abs(r.predictedRs() - r.actualRs()) / r.actualRs() * 100;
        double factor = r.actualRs() / r.predictedRs();
        jdbc.update("INSERT INTO bill_checks(home_id,predicted_rs,actual_rs,accuracy_percent) VALUES (?::uuid,?,?,?)",
            r.homeId(), r.predictedRs(), r.actualRs(), accuracy);
        jdbc.update("UPDATE homes SET calibration_factor=? WHERE id=?::uuid", factor, r.homeId());
        return Map.of("accuracyPercent", Math.round(accuracy * 100.0) / 100.0,
                      "calibrationFactor", Math.round(factor * 1000.0) / 1000.0,
                      "message", "Twin learned from your real bill. Next prediction will be closer.");
    }
}
