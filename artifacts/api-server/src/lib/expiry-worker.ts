/**
 * Booking Expiry Worker
 *
 * Runs on a timer and marks PENDING bookings as FAILED if they haven't
 * been confirmed within 2 minutes. Also restores the available seat count.
 */
import { pool } from "@workspace/db";
import { logger } from "./logger";

const EXPIRY_INTERVAL_MS = 30_000; // Check every 30 seconds

async function expireStaleBookings(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Find all PENDING bookings that have passed their expires_at
    const expiredResult = await client.query<{
      id: number;
      show_id: number;
      seats_booked: number;
    }>(
      `SELECT id, show_id, seats_booked FROM bookings
       WHERE status = 'PENDING' AND expires_at IS NOT NULL AND expires_at < NOW()
       FOR UPDATE SKIP LOCKED`
    );

    if (expiredResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return;
    }

    const expiredIds = expiredResult.rows.map((r) => r.id);

    // Mark them as FAILED
    await client.query(
      `UPDATE bookings SET status = 'FAILED' WHERE id = ANY($1::int[])`,
      [expiredIds]
    );

    // Restore seats per show
    const seatsByShow = new Map<number, number>();
    for (const row of expiredResult.rows) {
      seatsByShow.set(
        row.show_id,
        (seatsByShow.get(row.show_id) ?? 0) + row.seats_booked
      );
    }

    for (const [showId, seats] of seatsByShow) {
      await client.query(
        "UPDATE shows SET available_seats = available_seats + $1 WHERE id = $2",
        [seats, showId]
      );
    }

    await client.query("COMMIT");

    logger.info(
      { expiredIds },
      `Expired ${expiredIds.length} stale PENDING booking(s)`
    );
  } catch (err) {
    await client.query("ROLLBACK");
    logger.error(err, "Error during booking expiry sweep");
  } finally {
    client.release();
  }
}

export function startExpiryWorker(): NodeJS.Timeout {
  logger.info("Booking expiry worker started");
  return setInterval(() => {
    expireStaleBookings().catch((err) =>
      logger.error(err, "Unhandled error in expiry worker")
    );
  }, EXPIRY_INTERVAL_MS);
}
