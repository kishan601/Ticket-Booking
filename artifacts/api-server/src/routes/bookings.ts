import { Router, type IRouter } from "express";
import { db, showsTable, bookingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { pool } from "@workspace/db";
import { z } from "zod";

const router: IRouter = Router();

const createBookingSchema = z.object({
  showId: z.number().int().min(1),
  userName: z.string().min(1),
  seatsBooked: z.number().int().min(1),
});

/**
 * POST /bookings
 *
 * Uses a PostgreSQL advisory lock + SELECT FOR UPDATE to prevent race conditions.
 * The flow:
 *  1. Begin transaction
 *  2. Lock the show row with SELECT FOR UPDATE (prevents concurrent updates)
 *  3. Check available seats
 *  4. Decrement available_seats atomically
 *  5. Insert booking with CONFIRMED status
 *  6. Commit
 *
 * Any concurrent request will block at step 2 and wait for the lock to release,
 * at which point it will see the updated seat count and correctly reject if full.
 */
router.post("/bookings", async (req, res) => {
  const parsed = createBookingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: "ValidationError",
      message: parsed.error.issues.map((i) => i.message).join(", "),
    });
    return;
  }

  const { showId, userName, seatsBooked } = parsed.data;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Lock the show row to prevent concurrent overbooking
    const showResult = await client.query<{
      id: number;
      name: string;
      start_time: Date;
      total_seats: number;
      available_seats: number;
      created_at: Date;
    }>(
      "SELECT id, name, start_time, total_seats, available_seats, created_at FROM shows WHERE id = $1 FOR UPDATE",
      [showId]
    );

    if (showResult.rows.length === 0) {
      await client.query("ROLLBACK");
      res.status(404).json({ error: "NotFound", message: "Show not found" });
      return;
    }

    const show = showResult.rows[0];

    if (show.available_seats < seatsBooked) {
      await client.query("ROLLBACK");
      res.status(400).json({
        error: "NoSeatsAvailable",
        message: `Only ${show.available_seats} seat(s) available, requested ${seatsBooked}`,
      });
      return;
    }

    // Decrement available seats atomically within the transaction
    await client.query(
      "UPDATE shows SET available_seats = available_seats - $1 WHERE id = $2",
      [seatsBooked, showId]
    );

    // Booking expires 2 minutes from now (PENDING auto-fail window)
    const expiresAt = new Date(Date.now() + 2 * 60 * 1000);

    const bookingResult = await client.query<{
      id: number;
      show_id: number;
      user_name: string;
      seats_booked: number;
      status: "PENDING" | "CONFIRMED" | "FAILED";
      created_at: Date;
      expires_at: Date | null;
    }>(
      `INSERT INTO bookings (show_id, user_name, seats_booked, status, expires_at)
       VALUES ($1, $2, $3, 'CONFIRMED', $4)
       RETURNING id, show_id, user_name, seats_booked, status, created_at, expires_at`,
      [showId, userName, seatsBooked, expiresAt]
    );

    await client.query("COMMIT");

    const b = bookingResult.rows[0];
    res.status(201).json({
      id: b.id,
      showId: b.show_id,
      userName: b.user_name,
      seatsBooked: b.seats_booked,
      status: b.status,
      createdAt: b.created_at,
      expiresAt: b.expires_at,
    });
  } catch (err) {
    await client.query("ROLLBACK");
    req.log.error(err, "Failed to create booking");
    res
      .status(500)
      .json({ error: "InternalError", message: "Failed to create booking" });
  } finally {
    client.release();
  }
});

router.get("/bookings/:bookingId", async (req, res) => {
  const bookingId = parseInt(req.params.bookingId, 10);
  if (isNaN(bookingId)) {
    res
      .status(400)
      .json({ error: "ValidationError", message: "Invalid bookingId" });
    return;
  }

  try {
    const [booking] = await db
      .select()
      .from(bookingsTable)
      .where(eq(bookingsTable.id, bookingId));

    if (!booking) {
      res.status(404).json({ error: "NotFound", message: "Booking not found" });
      return;
    }

    res.json({
      id: booking.id,
      showId: booking.showId,
      userName: booking.userName,
      seatsBooked: booking.seatsBooked,
      status: booking.status,
      createdAt: booking.createdAt,
      expiresAt: booking.expiresAt,
    });
  } catch (err) {
    req.log.error(err, "Failed to get booking");
    res
      .status(500)
      .json({ error: "InternalError", message: "Failed to get booking" });
  }
});

/**
 * POST /bookings/:bookingId/cancel
 * Cancels a CONFIRMED or PENDING booking and restores the seats.
 */
router.post("/bookings/:bookingId/cancel", async (req, res) => {
  const bookingId = parseInt(req.params.bookingId, 10);
  if (isNaN(bookingId)) {
    res
      .status(400)
      .json({ error: "ValidationError", message: "Invalid bookingId" });
    return;
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const bookingResult = await client.query<{
      id: number;
      show_id: number;
      user_name: string;
      seats_booked: number;
      status: "PENDING" | "CONFIRMED" | "FAILED";
      created_at: Date;
      expires_at: Date | null;
    }>(
      "SELECT id, show_id, user_name, seats_booked, status, created_at, expires_at FROM bookings WHERE id = $1 FOR UPDATE",
      [bookingId]
    );

    if (bookingResult.rows.length === 0) {
      await client.query("ROLLBACK");
      res.status(404).json({ error: "NotFound", message: "Booking not found" });
      return;
    }

    const booking = bookingResult.rows[0];

    if (booking.status === "FAILED") {
      await client.query("ROLLBACK");
      res.status(400).json({
        error: "CannotCancel",
        message: "Cannot cancel a FAILED booking",
      });
      return;
    }

    // Update booking status to FAILED (cancelled)
    await client.query(
      "UPDATE bookings SET status = 'FAILED' WHERE id = $1",
      [bookingId]
    );

    // Restore seats
    await client.query(
      "UPDATE shows SET available_seats = available_seats + $1 WHERE id = $2",
      [booking.seats_booked, booking.show_id]
    );

    await client.query("COMMIT");

    res.json({
      id: booking.id,
      showId: booking.show_id,
      userName: booking.user_name,
      seatsBooked: booking.seats_booked,
      status: "FAILED",
      createdAt: booking.created_at,
      expiresAt: booking.expires_at,
    });
  } catch (err) {
    await client.query("ROLLBACK");
    req.log.error(err, "Failed to cancel booking");
    res
      .status(500)
      .json({ error: "InternalError", message: "Failed to cancel booking" });
  } finally {
    client.release();
  }
});

export default router;
