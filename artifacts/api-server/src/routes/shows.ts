import { Router, type IRouter } from "express";
import { db, showsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

const createShowSchema = z.object({
  name: z.string().min(1),
  startTime: z.string().datetime(),
  totalSeats: z.number().int().min(1),
});

router.get("/shows", async (req, res) => {
  try {
    const shows = await db.select().from(showsTable).orderBy(showsTable.startTime);
    res.json({ shows });
  } catch (err) {
    req.log.error(err, "Failed to list shows");
    res.status(500).json({ error: "InternalError", message: "Failed to list shows" });
  }
});

router.post("/shows", async (req, res) => {
  const parsed = createShowSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: "ValidationError",
      message: parsed.error.issues.map((i) => i.message).join(", "),
    });
    return;
  }

  const { name, startTime, totalSeats } = parsed.data;
  try {
    const [show] = await db
      .insert(showsTable)
      .values({
        name,
        startTime: new Date(startTime),
        totalSeats,
        availableSeats: totalSeats,
      })
      .returning();
    res.status(201).json(show);
  } catch (err) {
    req.log.error(err, "Failed to create show");
    res.status(500).json({ error: "InternalError", message: "Failed to create show" });
  }
});

router.get("/shows/:showId", async (req, res) => {
  const showId = parseInt(req.params.showId, 10);
  if (isNaN(showId)) {
    res.status(400).json({ error: "ValidationError", message: "Invalid showId" });
    return;
  }

  try {
    const [show] = await db
      .select()
      .from(showsTable)
      .where(eq(showsTable.id, showId));

    if (!show) {
      res.status(404).json({ error: "NotFound", message: "Show not found" });
      return;
    }

    res.json(show);
  } catch (err) {
    req.log.error(err, "Failed to get show");
    res.status(500).json({ error: "InternalError", message: "Failed to get show" });
  }
});

export default router;
