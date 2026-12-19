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
public class RoomDeviceController {
    private final JdbcTemplate jdbc;
    private final JwtService jwt;
    public RoomDeviceController(JdbcTemplate jdbc, JwtService jwt) { this.jdbc = jdbc; this.jwt = jwt; }

    public record RoomRequest(String homeId, String name, double sizeSqFt,
        boolean hasAc, int floor, String sunExposure) {}
    public record DeviceRequest(String homeId, String name, String type, String brand,
        String controlMethod, int powerWatts, boolean safetyLocked) {}

    private UUID userId(String auth) {
        if (auth == null || !auth.startsWith("Bearer ")) return null;
        try {
            Claims c = jwt.parse(auth.substring(7));
            return UUID.fromString(String.valueOf(c.get("uid")));
        } catch (Exception e) { return null; }
    }

    private boolean owns(String homeId, UUID uid) {
        if (homeId == null || uid == null) return false;
        Integer n = jdbc.queryForObject(
            "SELECT COUNT(*) FROM homes WHERE id=?::uuid AND owner_id=?", Integer.class, homeId, uid);
        return n != null && n > 0;
    }

    @PostMapping("/rooms")
    public ResponseEntity<Map<String, Object>> addRoom(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @RequestBody RoomRequest r) {
        if (!owns(r.homeId(), userId(auth)))
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Login and your own home required"));
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO rooms(id,home_id,name,size_sqft,has_ac,floor,sun_exposure) VALUES (?,?::uuid,?,?,?,?,?)",
            id, r.homeId(), r.name(), r.sizeSqFt(), r.hasAc(), r.floor(), r.sunExposure());
        return ResponseEntity.ok(Map.of("id", id.toString(), "name", r.name(), "saved", true));
    }

    @GetMapping("/rooms")
    public ResponseEntity<List<Map<String, Object>>> rooms(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @RequestParam String homeId) {
        if (!owns(homeId, userId(auth))) return ResponseEntity.status(HttpStatus.FORBIDDEN).body(List.of());
        return ResponseEntity.ok(jdbc.queryForList(
            "SELECT id::text,name,size_sqft,has_ac,floor,sun_exposure FROM rooms WHERE home_id=?::uuid ORDER BY created_at", homeId));
    }

    @PostMapping("/devices")
    public ResponseEntity<Map<String, Object>> addDevice(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @RequestBody DeviceRequest r) {
        if (!owns(r.homeId(), userId(auth)))
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Login and your own home required"));
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO devices(id,home_id,name,type,brand,control_method,power_watts,safety_locked) VALUES (?,?::uuid,?,?,?,?,?,?)",
            id, r.homeId(), r.name(), r.type(), r.brand(), r.controlMethod(), r.powerWatts(), r.safetyLocked());
        return ResponseEntity.ok(Map.of("id", id.toString(), "name", r.name(), "saved", true));
    }

    @GetMapping("/devices")
    public ResponseEntity<List<Map<String, Object>>> devices(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @RequestParam String homeId) {
        if (!owns(homeId, userId(auth))) return ResponseEntity.status(HttpStatus.FORBIDDEN).body(List.of());
        return ResponseEntity.ok(jdbc.queryForList(
            "SELECT id::text,name,type,brand,control_method,power_watts,safety_locked FROM devices WHERE home_id=?::uuid ORDER BY created_at", homeId));
    }
}
