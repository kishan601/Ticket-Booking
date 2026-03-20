# Ticket Booking System — Backend API

A production-ready backend API for a ticket booking system (similar to RedBus, BookMyShow, or Doctor Appointment booking). Built with **Node.js**, **Express 5**, **PostgreSQL**, and **Drizzle ORM**.

---

## Features

- **Admin**: Create shows, bus trips, or doctor slots with a name, start time, and seat count
- **Users**: List available shows and book one or more seats
- **Concurrency-safe**: Uses PostgreSQL row-level locking (`SELECT FOR UPDATE`) within transactions to prevent race conditions and overbooking
- **Booking statuses**: `PENDING`, `CONFIRMED`, `FAILED`
- **Auto-expiry (Bonus)**: A background worker marks `PENDING` bookings as `FAILED` after 2 minutes and restores seats

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 24 |
| Framework | Express 5 |
| Database | PostgreSQL |
| ORM | Drizzle ORM |
| Validation | Zod v4 |
| API Contract | OpenAPI 3.1 |
| Language | TypeScript |

---

## Setup Instructions

### Prerequisites

- Node.js 24+
- pnpm 9+
- PostgreSQL database (set `DATABASE_URL` env variable)

### Installation

```bash
pnpm install
```

### Environment Variables

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `PORT` | Port for the API server |

### Run in Development

```bash
pnpm --filter @workspace/api-server run dev
```

### Push Database Schema

```bash
pnpm --filter @workspace/db run push
```

### Build for Production

```bash
pnpm --filter @workspace/api-server run build
```

---

## API Documentation

### Base URL

All endpoints are prefixed with `/api`.

---

### Shows (Admin & User)

#### `GET /api/shows`

List all available shows/trips/slots.

**Response 200:**
```json
{
  "shows": [
    {
      "id": 1,
      "name": "Express Bus - Mumbai to Pune",
      "startTime": "2025-06-01T08:00:00Z",
      "totalSeats": 40,
      "availableSeats": 35,
      "createdAt": "2025-05-01T10:00:00Z"
    }
  ]
}
```

---

#### `POST /api/shows`

Create a new show (Admin endpoint).

**Request body:**
```json
{
  "name": "Express Bus - Mumbai to Pune",
  "startTime": "2025-06-01T08:00:00.000Z",
  "totalSeats": 40
}
```

**Response 201:**
```json
{
  "id": 1,
  "name": "Express Bus - Mumbai to Pune",
  "startTime": "2025-06-01T08:00:00Z",
  "totalSeats": 40,
  "availableSeats": 40,
  "createdAt": "2025-05-01T10:00:00Z"
}
```

---

#### `GET /api/shows/:showId`

Get a specific show by ID.

---

### Bookings

#### `POST /api/bookings`

Book one or more seats for a show. Handles concurrent requests safely.

**Request body:**
```json
{
  "showId": 1,
  "userName": "Alice",
  "seatsBooked": 2
}
```

**Response 201:**
```json
{
  "id": 42,
  "showId": 1,
  "userName": "Alice",
  "seatsBooked": 2,
  "status": "CONFIRMED",
  "createdAt": "2025-05-01T10:05:00Z",
  "expiresAt": "2025-05-01T10:07:00Z"
}
```

**Response 400 (no seats):**
```json
{
  "error": "NoSeatsAvailable",
  "message": "Only 1 seat(s) available, requested 2"
}
```

---

#### `GET /api/bookings/:bookingId`

Get booking status.

---

#### `POST /api/bookings/:bookingId/cancel`

Cancel a `CONFIRMED` or `PENDING` booking. Restores seats.

---

### Health

#### `GET /api/healthz`

Returns `{ "status": "ok" }`.

---

## Concurrency Strategy

Every booking request:
1. Opens a PostgreSQL transaction (`BEGIN`)
2. Locks the target show row using `SELECT FOR UPDATE` — concurrent requests block here until the lock is released
3. Checks `available_seats`; rejects if insufficient
4. Decrements `available_seats` atomically
5. Inserts the booking record with `CONFIRMED` status
6. Commits

This guarantees that no two concurrent requests can both see the same seat count and both succeed — the second request will always see the decremented count after the first commits.

---

## System Design Document

See [SYSTEM_DESIGN.md](./SYSTEM_DESIGN.md) for the full production scaling write-up.
