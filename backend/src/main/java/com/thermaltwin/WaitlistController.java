package com.thermaltwin;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class WaitlistController {
    private final JdbcTemplate jdbc;
    public WaitlistController(JdbcTemplate jdbc) { this.jdbc = jdbc; }
    public record JoinRequest(String email, String plan) {}

    @PostMapping("/waitlist")
    public Map<String, Object> join(@RequestBody JoinRequest req) {
        jdbc.update("INSERT INTO waitlist(email,plan) VALUES (?,?) ON CONFLICT (email) DO NOTHING",
            req.email(), req.plan());
        Integer count = jdbc.queryForObject("SELECT count(*) FROM waitlist", Integer.class);
        return Map.of("joined", true, "position", count);
    }
}
