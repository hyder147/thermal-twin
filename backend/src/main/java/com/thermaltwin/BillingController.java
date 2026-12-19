package com.thermaltwin;

import io.jsonwebtoken.Claims;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/billing")
@CrossOrigin(origins = "*")
public class BillingController {
    private final JdbcTemplate jdbc;
    private final JwtService jwt;
    private final String adminKey;

    private static final Map<String, Integer> PLANS = Map.of(
            "household", 999,
            "pro_solar", 1499);

    public BillingController(JdbcTemplate jdbc, JwtService jwt,
                             @Value("${admin.key:${ADMIN_KEY:}}") String adminKey) {
        this.jdbc = jdbc;
        this.jwt = jwt;
        this.adminKey = adminKey;
    }

    public record CheckoutRequest(String plan) {}
    public record ConfirmRequest(String reference) {}

    private UUID userId(String auth) {
        if (auth == null || !auth.startsWith("Bearer ")) return null;
        try {
            Claims c = jwt.parse(auth.substring(7));
            return UUID.fromString(String.valueOf(c.get("uid")));
        } catch (Exception e) { return null; }
    }

    private Map<String, Object> view(Map<String, Object> r) {
        return Map.of(
                "plan", String.valueOf(r.get("plan")),
                "amountRs", r.get("amount_rs"),
                "status", String.valueOf(r.get("status")),
                "reference", String.valueOf(r.get("reference")),
                "expiresAt", r.get("expires_at") == null ? "" : String.valueOf(r.get("expires_at")));
    }

    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> me(
            @RequestHeader(value = "Authorization", required = false) String auth) {
        UUID uid = userId(auth);
        if (uid == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Login required"));
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT plan, amount_rs, status, reference, expires_at FROM subscriptions " +
                "WHERE user_id = ? AND status IN ('active','pending') ORDER BY created_at DESC LIMIT 1", uid);
        if (rows.isEmpty()) return ResponseEntity.ok(Map.of("plan", "free", "status", "active", "amountRs", 0));
        return ResponseEntity.ok(view(rows.get(0)));
    }

    @PostMapping("/checkout")
    public ResponseEntity<Map<String, Object>> checkout(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @RequestBody CheckoutRequest req) {
        UUID uid = userId(auth);
        if (uid == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Login required"));
        Integer amount = req.plan() == null ? null : PLANS.get(req.plan());
        if (amount == null) return ResponseEntity.badRequest().body(Map.of("error", "Unknown plan"));
        List<Map<String, Object>> pending = jdbc.queryForList(
                "SELECT plan, amount_rs, status, reference, expires_at FROM subscriptions " +
                "WHERE user_id = ? AND plan = ? AND status = 'pending' ORDER BY created_at DESC LIMIT 1", uid, req.plan());
        if (!pending.isEmpty()) return ResponseEntity.ok(view(pending.get(0)));
        String reference = "TT-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        jdbc.update("INSERT INTO subscriptions (user_id, plan, amount_rs, reference) VALUES (?, ?, ?, ?)",
                uid, req.plan(), amount, reference);
        return ResponseEntity.ok(Map.of(
                "plan", req.plan(), "amountRs", amount, "status", "pending", "reference", reference,
                "instructions", "Pay Rs " + amount + " via JazzCash/Easypaisa/bank and quote reference " + reference + ". Your plan activates after confirmation."));
    }

    @PostMapping("/confirm")
    public ResponseEntity<Map<String, Object>> confirm(
            @RequestHeader(value = "X-Admin-Key", required = false) String key,
            @RequestBody ConfirmRequest req) {
        if (adminKey == null || adminKey.isBlank() || !adminKey.equals(key)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Admin key required"));
        }
        int updated = jdbc.update(
                "UPDATE subscriptions SET status = 'active', expires_at = now() + interval '30 days' " +
                "WHERE reference = ? AND status = 'pending'", req.reference());
        if (updated == 0) return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Pending reference not found"));
        return ResponseEntity.ok(Map.of("reference", req.reference(), "status", "active"));
    }
}
