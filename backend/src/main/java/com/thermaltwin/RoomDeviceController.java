package com.thermaltwin;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class RoomDeviceController {
    private final JdbcTemplate jdbc;
    public RoomDeviceController(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public record RoomRequest(String homeId, String name, double sizeSqFt,
        boolean hasAc, int floor, String sunExposure) {}
    public record DeviceRequest(String homeId, String name, String type, String brand,
        String controlMethod, int powerWatts, boolean safetyLocked) {}

    @PostMapping("/rooms")
    public Map<String, Object> addRoom(@RequestBody RoomRequest r) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO rooms(id,home_id,name,size_sqft,has_ac,floor,sun_exposure) VALUES (?,?::uuid,?,?,?,?,?)",
            id, r.homeId(), r.name(), r.sizeSqFt(), r.hasAc(), r.floor(), r.sunExposure());
        return Map.of("id", id.toString(), "name", r.name(), "saved", true);
    }

    @GetMapping("/rooms")
    public List<Map<String, Object>> rooms(@RequestParam String homeId) {
        return jdbc.queryForList("SELECT id::text,name,size_sqft,has_ac,floor,sun_exposure FROM rooms WHERE home_id=?::uuid ORDER BY created_at", homeId);
    }

    @PostMapping("/devices")
    public Map<String, Object> addDevice(@RequestBody DeviceRequest r) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO devices(id,home_id,name,type,brand,control_method,power_watts,safety_locked) VALUES (?,?::uuid,?,?,?,?,?,?)",
            id, r.homeId(), r.name(), r.type(), r.brand(), r.controlMethod(), r.powerWatts(), r.safetyLocked());
        return Map.of("id", id.toString(), "name", r.name(), "saved", true);
    }

    @GetMapping("/devices")
    public List<Map<String, Object>> devices(@RequestParam String homeId) {
        return jdbc.queryForList("SELECT id::text,name,type,brand,control_method,power_watts,safety_locked FROM devices WHERE home_id=?::uuid ORDER BY created_at", homeId);
    }
}
