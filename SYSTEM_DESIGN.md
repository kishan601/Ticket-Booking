# System Design: Production-Grade Ticket Booking System

## Overview

This document outlines the architecture and design decisions for scaling the ticket booking system to production (similar to RedBus or BookMyShow), handling millions of concurrent users.

---

## High-Level Architecture

```
                          ┌────────────────────┐
                          │    Client Apps      │
                          │  (Web / Mobile)     │
                          └────────┬───────────┘
                                   │ HTTPS
                          ┌────────▼───────────┐
                          │    API Gateway /    │
                          │    Load Balancer    │
                          │  (NGINX / AWS ALB)  │
                          └──┬─────────────────┘
              ┌──────────────┼──────────────────┐
              │              │                  │
     ┌────────▼──┐   ┌───────▼───┐   ┌──────────▼──┐
     │ API Server│   │ API Server│   │  API Server  │
     │ (Node.js) │   │ (Node.js) │   │  (Node.js)   │
     └─────┬─────┘   └─────┬─────┘   └──────┬───────┘
           │               │                 │
           └───────────────┼─────────────────┘
                           │
              ┌────────────▼────────────┐
              │     Message Queue       │
              │  (Redis / RabbitMQ /    │
              │   AWS SQS)              │
              └────────────┬────────────┘
                           │
              ┌────────────▼────────────┐
              │    Booking Workers      │
              │  (Background Services)  │
              └────────────┬────────────┘
                           │
              ┌────────────▼────────────┐
              │    PostgreSQL Cluster   │
              │  Primary + Replicas     │
              └────────────┬────────────┘
                           │
              ┌────────────▼────────────┐
              │    Redis Cache          │
              │  (Show listings,        │
              │   seat counts)          │
              └─────────────────────────┘
```

---

## Key Components

| Component | Role |
|---|---|
| API Gateway / Load Balancer | TLS termination, rate limiting, routing to API server pods |
| API Servers (stateless) | Handle REST requests; horizontally scalable |
| Message Queue | Decouple booking requests from processing for high burst traffic |
| Booking Workers | Consume queue messages, apply DB transactions, send confirmations |
| PostgreSQL Primary | Source of truth for all writes (shows, bookings) |
| PostgreSQL Read Replicas | Serve read-heavy traffic (list shows, get booking) |
| Redis Cache | Cache available seat counts and show listings |
| Expiry Worker | Sweep PENDING bookings and release seats on timeout |

---

## Database Design

### Tables

#### `shows`
| Column | Type | Notes |
|---|---|---|
| `id` | SERIAL PK | |
| `name` | TEXT | Show/bus/doctor name |
| `start_time` | TIMESTAMPTZ | |
| `total_seats` | INTEGER | Immutable after creation |
| `available_seats` | INTEGER | Decremented on booking |
| `created_at` | TIMESTAMPTZ | |

**Index:** `(start_time)` for time-based queries.

#### `bookings`
| Column | Type | Notes |
|---|---|---|
| `id` | SERIAL PK | |
| `show_id` | INTEGER FK → shows | |
| `user_name` | TEXT | |
| `seats_booked` | INTEGER | |
| `status` | ENUM(PENDING, CONFIRMED, FAILED) | |
| `created_at` | TIMESTAMPTZ | |
| `expires_at` | TIMESTAMPTZ | For PENDING expiry |

**Indexes:**
- `(show_id)` for joining bookings to shows
- `(status, expires_at)` for the expiry worker sweep

### Scaling the Database

**Read Replicas:**
- Route `GET /shows`, `GET /bookings/:id` to read replicas
- Only booking writes and cancellations go to the primary

**Connection Pooling:**
- Use PgBouncer in front of PostgreSQL to pool thousands of short-lived connections into a smaller set of persistent DB connections

**Sharding (at extreme scale):**
- Shard by `show_id` — all seats and bookings for a given show live on the same shard, avoiding cross-shard transactions
- Use a routing layer (e.g., Citus, Vitess, or custom hash-ring) to direct requests to the correct shard

**Partitioning:**
- Partition the `bookings` table by `created_at` (monthly) for archival and query performance

---

## Concurrency Control

### Current (MVP) Strategy: `SELECT FOR UPDATE`

Each booking request opens a transaction and acquires a row-level lock on the show record. This ensures:
- Only one transaction can decrement `available_seats` at a time
- No overbooking is possible even under high concurrent load
- Automatic rollback on failure restores consistency

**Trade-off:** Under very high concurrency (thousands of requests/second for one show), lock contention increases latency. Requests queue up waiting for the lock.

### Production Strategy: Optimistic Locking or Queue

**Option A — Optimistic Concurrency (Version Field):**
- Add a `version` column to `shows`
- On update: `UPDATE shows SET available_seats = ?, version = version + 1 WHERE id = ? AND version = ?`
- If 0 rows updated, retry (conflict detected)
- Avoids lock contention; suitable for moderate concurrency

**Option B — Message Queue + Single Consumer per Show:**
- API servers publish booking requests to a queue (e.g., Redis Queue, SQS)
- A dedicated booking worker per show processes requests sequentially
- Eliminates DB lock contention entirely; the worker is the single authority on seat allocation
- Enables easy horizontal scaling for different shows

**Option C — Redis Atomic Decrement:**
- Cache `available_seats` in Redis
- Use Redis `DECRBY` (atomic) to reserve seats: if result >= 0, proceed to DB insert
- If result < 0, `INCRBY` to undo and reject
- Redis handles burst traffic; DB write happens asynchronously
- Requires a reconciliation mechanism to keep Redis and DB in sync

---

## Caching Strategy

### What to Cache

| Data | Cache | TTL |
|---|---|---|
| Show listings (`GET /shows`) | Redis | 30 seconds |
| Individual show details | Redis | 60 seconds |
| Available seat count (read-only display) | Redis | 5–10 seconds |

### Cache Invalidation

- On `POST /shows`: invalidate the show listing cache
- On booking/cancel: update or invalidate the show's seat count cache
- Use a write-through or cache-aside pattern

### Redis Configuration

- Use Redis Cluster for high availability
- Replicate cache data across zones
- Set appropriate eviction policies (`allkeys-lru`) so the cache degrades gracefully under memory pressure

---

## Message Queue Usage

For production-scale booking (e.g., popular shows selling out in seconds):

```
User Request → API Server → Queue (per show) → Booking Worker → DB → Notify User
```

**Benefits:**
- API server returns immediately with a `PENDING` status and a booking ID
- Worker processes the queue sequentially, eliminating lock contention
- Supports rate limiting and backpressure naturally
- Failed requests can be retried without user intervention

**Queue Options:**
- **Redis Lists / BullMQ** — simple, in-process, good for small-medium scale
- **RabbitMQ** — feature-rich, durable queues, dead-letter exchanges
- **AWS SQS** — managed, scales infinitely, FIFO queues ensure ordering per show

**Expiry Flow with Queue:**
1. Worker inserts booking as `PENDING` with an `expires_at` of now + 2 minutes
2. Worker processes seat allocation atomically
3. If successful, updates status to `CONFIRMED`
4. Expiry worker sweeps for stale `PENDING` bookings and restores seats

---

## Additional Production Considerations

### Rate Limiting
- Apply per-user or per-IP rate limiting at the API Gateway (e.g., 10 booking attempts/minute)
- Prevents abuse and reduces lock contention from bot traffic

### Idempotency
- Accept an optional `idempotencyKey` header on `POST /bookings`
- Cache the result for 24 hours so duplicate requests return the same booking

### Observability
- Structured JSON logging (Pino) with request IDs
- Metrics: booking success rate, seat availability, lock wait times (Prometheus + Grafana)
- Distributed tracing (OpenTelemetry) across API servers and workers
- Alerts on high PENDING rates (may indicate worker lag)

### Authentication & Authorization
- Add JWT or session-based auth to distinguish admin from user endpoints
- Admin endpoints (`POST /shows`) should require an admin role

### Notifications
- After booking confirmation, publish a notification event to a queue
- Email/SMS service consumes the event and sends confirmation to the user
- Decouples notification latency from the booking flow

---

## Architecture Diagram (Text)

```
[Browser / App]
      │
      ▼
[Load Balancer] ──── Rate Limiter ──── DDoS Protection
      │
   ┌──┴──┬──────┐
[API] [API] [API]  (stateless, horizontally scaled)
   └──┬──┘
      │
  ┌───▼────────────┐        ┌──────────────┐
  │  Redis Cache   │        │  Message     │
  │  (seat counts, │        │  Queue       │
  │   show lists)  │        │  (per show)  │
  └────────────────┘        └──────┬───────┘
                                   │
                           ┌───────▼───────┐
                           │ Booking Worker│
                           │ (per-show     │
                           │  consumer)    │
                           └───────┬───────┘
                                   │
                    ┌──────────────▼──────────────┐
                    │     PostgreSQL Cluster       │
                    │  Primary (writes)            │
                    │  Replica 1, 2 (reads)        │
                    └──────────────┬──────────────┘
                                   │
                    ┌──────────────▼──────────────┐
                    │  PgBouncer (connection pool) │
                    └─────────────────────────────┘
```
