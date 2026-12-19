package com.thermaltwin;

import io.jsonwebtoken.Claims;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {
    private final JdbcTemplate jdbc;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    public AuthController(JdbcTemplate jdbc, PasswordEncoder encoder, JwtService jwt) {
        this.jdbc = jdbc;
        this.encoder = encoder;
        this.jwt = jwt;
    }

    public record RegisterRequest(String email, String password, String name) {}
    public record LoginRequest(String email, String password) {}

    private String clean(String email) {
        return email == null ? "" : email.trim().toLowerCase();
    }

    @PostMapping("/register")
    public ResponseEntity<Map<String, Object>> register(@RequestBody RegisterRequest req) {
        String email = clean(req.email());
        if (email.isBlank() || req.password() == null || req.password().length() < 6) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email and password (6+ chars) required"));
        }
        Integer exists = jdbc.queryForObject(
                "SELECT COUNT(*) FROM users WHERE email = ?", Integer.class, email);
        if (exists != null && exists > 0) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "Email already registered"));
        }
        UUID id = jdbc.queryForObject(
                "INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?) RETURNING id",
                UUID.class, email, encoder.encode(req.password()), req.name());
        return ResponseEntity.ok(Map.of(
                "token", jwt.generate(email, id),
                "user", Map.of("id", id.toString(), "email", email,
                        "name", req.name() == null ? "" : req.name())));
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody LoginRequest req) {
        String email = clean(req.email());
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT id, email, password_hash, name FROM users WHERE email = ?", email);
        if (rows.isEmpty() || req.password() == null ||
                !encoder.matches(req.password(), String.valueOf(rows.get(0).get("password_hash")))) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Invalid email or password"));
        }
        UUID id = (UUID) rows.get(0).get("id");
        Object name = rows.get(0).get("name");
        return ResponseEntity.ok(Map.of(
                "token", jwt.generate(email, id),
                "user", Map.of("id", id.toString(), "email", email,
                        "name", name == null ? "" : String.valueOf(name))));
    }

    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> me(
            @RequestHeader(value = "Authorization", required = false) String auth) {
        try {
            if (auth == null || !auth.startsWith("Bearer ")) throw new IllegalArgumentException();
            Claims claims = jwt.parse(auth.substring(7));
            return ResponseEntity.ok(Map.of(
                    "email", claims.getSubject(),
                    "id", String.valueOf(claims.get("uid"))));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Invalid token"));
        }
    }
}
