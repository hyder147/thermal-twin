# Thermal Twin

**A digital twin for your home's energy.** Physics-informed simulator of home heat, AC load, solar generation, and electricity tariffs — it predicts tomorrow's bill and recommends when to pre-cool and shift loads to save money, with predicted-vs-actual proof.

Built for homes where electricity is expensive and summers are brutal: know what tomorrow will cost before it happens, and get a plan to pay less.

## Screenshots

### Home - your twin at a glance

![Home](docs/screenshots/home.png)

### Plan - pre-cool and shift loads

![Plan](docs/screenshots/plan.png)

### Devices - connect and control

![Devices](docs/screenshots/devices.png)

### Reports - predicted vs actual proof

![Reports](docs/screenshots/reports.png)

### Account - plans and activation

![Account](docs/screenshots/account.png)

## What it does

### Simulate and predict
- **Home profile** — rooms, AC count, solar capacity (kW), and your electricity tariff
- **Hourly weather + solar simulation** — how heat and sunlight move through your home across the day
- **Bill prediction vs optimised plan** — what you'll pay if you do nothing, next to what you'd pay following the plan
- **Pre-cooling and load shifting** — recommendations on when to run the AC and heavy loads so cheaper hours do the work
- **Savings proof screen** — predicted vs actual, so the savings claim is checked against reality, not just promised

### Your home, modelled
- **Rooms and devices** — owner-locked homes with per-room devices, managed from a My Home view
- **3D house view** — see the home as a living twin, not just numbers in a table
- **Connect devices** — 3-mode device connection, including Bluetooth provisioning, and an auto-house view built from your connected devices
- **Satellite panel** — your roof and solar context from above

### Built for real users
- **Bill upload and bill check** — bring your actual electricity bill and calibrate the twin against it
- **Reports** — shareable savings reports
- **WhatsApp plan delivery** — get your daily plan where you already are
- **Urdu voice panel** — guidance in Urdu, not just English
- **Accounts and plans** — JWT login/register, pricing plans, checkout, and an admin panel for activation

## Tech stack

| Layer | Choice |
| --- | --- |
| Backend | Java 21, Spring Boot 4, Spring Security, Spring JDBC |
| Database | PostgreSQL 17, Flyway migrations |
| Frontend | React 19, Vite, Three.js (3D house) |
| Auth | JWT, owner-locked homes/rooms/devices |
| Delivery | PWA-first, software only — no hardware required |

## How it fits together

```mermaid
flowchart LR
    U[Homeowner] --> FE[React PWA<br/>3D twin, plan, proof]
    FE -->|REST API| BE[Spring Boot backend]
    BE --> SIM[Thermal + solar<br/>simulation]
    BE --> DB[(PostgreSQL<br/>homes, rooms, devices)]
    BE --> W[Weather data]
    BE --> WA[WhatsApp plan]
```

The backend owns the physics and the money: it simulates the home hour by hour, prices it against the tariff, and searches for the cheaper schedule. The frontend makes that visible — the twin, the plan, and the proof that it worked.

## Run it locally

Prerequisites: JDK 21+, Maven, Node.js 18+, Docker.

1. Start the database: `docker compose up -d` (PostgreSQL on port 5441).
2. Start the backend: `cd backend && mvn spring-boot:run` (API on http://localhost:8082; Flyway migrates on first start).
3. Start the frontend: `cd frontend && npm install && npm run dev`.

## Status

Actively developed in phases: simulation core, owner-locked homes/rooms/devices, auth, payments and plans, device connection (including Bluetooth provisioning), satellite panel, reports, bill calibration, WhatsApp delivery, and Urdu voice. PWA first; no hardware required to start.

## Why I built it

Electricity bills arrive after the damage is done. Thermal Twin flips that: model the home, predict the bill before the day starts, and give the homeowner a concrete plan — pre-cool now, shift this load, save this much — then prove it against the actual bill.
