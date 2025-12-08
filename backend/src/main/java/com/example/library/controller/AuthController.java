 package com.example.library.controller;

import com.example.library.model.User;
import com.example.library.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    private final UserRepository userRepo;

    // track active logged-in users (in-memory)
    private final Set<String> activeUsers = ConcurrentHashMap.newKeySet();

    @Autowired
    public AuthController(UserRepository userRepo) {
        this.userRepo = userRepo;
    }

    // ---------------- REGISTER ----------------
    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody User u) {

        if (u.getName() == null || u.getEmail() == null || u.getPassword() == null) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "All fields required"));
        }

        if (u.getRole() == null) {
            u.setRole("USER");
        }

        User saved = userRepo.save(u);

        Map<String, Object> resp = new HashMap<>();
        resp.put("success", true);
        resp.put("id", saved.getId());
        resp.put("username", saved.getName());
        resp.put("email", saved.getEmail());
        resp.put("role", saved.getRole());
        resp.put("message", "Registration successful");

        return ResponseEntity.ok(resp);
    }

    // ---------------- LOGIN ----------------
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest req) {

        if (req.getUsername() == null || req.getPassword() == null) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Username and password required"));
        }

        Optional<User> opt = userRepo.findByEmailIgnoreCase(req.getUsername());

        if (opt.isPresent()) {
            User user = opt.get();

            if (req.getPassword().equals(user.getPassword())) {
                String username = (user.getName() != null) ? user.getName() : user.getEmail();
                String role = (user.getRole() != null) ? user.getRole() : "USER";

                // add to active users set (identified by email)
                if (user.getEmail() != null) activeUsers.add(user.getEmail().toLowerCase());

                LoginResponse resp = new LoginResponse(true, user.getId(), username, user.getEmail(), role, "Login successful");
                return ResponseEntity.ok(resp);
            }
        }

        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("success", false, "message", "Invalid credentials"));
    }

    // ---------------- LOGOUT ----------------
    // frontend should call this on logout (send { "email": "user@example.com" })
    @PostMapping("/logout")
    public ResponseEntity<?> logout(@RequestBody Map<String, String> body) {
        String email = body.get("email");
        if (email != null) {
            activeUsers.remove(email.toLowerCase());
        }
        return ResponseEntity.ok(Map.of("success", true, "message", "Logged out"));
    }

    // ---------------- STATS ----------------
    @GetMapping("/stats")
    public ResponseEntity<?> stats() {
        long totalUsers = userRepo.count();
        long totalAdmins = userRepo.findAll().stream()
                .filter(u -> u.getRole() != null && u.getRole().equalsIgnoreCase("ADMIN"))
                .count();

        Map<String, Object> resp = new HashMap<>();
        resp.put("totalUsers", totalUsers);
        resp.put("totalAdmins", totalAdmins);
        resp.put("activeCount", activeUsers.size());

        return ResponseEntity.ok(resp);
    }

    // Optional: return all users (used by frontend to show list)
    // if you already have /api/users, you can skip this; included for convenience
    @GetMapping("/all-users")
    public ResponseEntity<?> allUsers() {
        List<User> all = userRepo.findAll();
        // remove passwords before sending
        List<Map<String, Object>> out = new ArrayList<>();
        for (User u : all) {
            Map<String,Object> m = new HashMap<>();
            m.put("id", u.getId());
            m.put("name", u.getName());
            m.put("email", u.getEmail());
            m.put("role", u.getRole());
            out.add(m);
        }
        return ResponseEntity.ok(out);
    }

    // ---------------- DTOS ----------------
    public static class LoginRequest {
        private String username;
        private String password;
        public String getUsername() { return username; }
        public void setUsername(String username) { this.username = username; }
        public String getPassword() { return password; }
        public void setPassword(String password) { this.password = password; }
    }

    public static class LoginResponse {
        private boolean success;
        private Long id;
        private String username;
        private String email;
        private String role;
        private String message;

        public LoginResponse(boolean success, Long id, String username, String email, String role, String message) {
            this.success = success;
            this.id = id;
            this.username = username;
            this.email = email;
            this.role = role;
            this.message = message;
        }

        // getters (Jackson will use these)
        public boolean isSuccess() { return success; }
        public Long getId() { return id; }
        public String getUsername() { return username; }
        public String getEmail() { return email; }
        public String getRole() { return role; }
        public String getMessage() { return message; }
    }
}
