import { Router, type IRouter } from "express";
import healthRouter from "./health";
import showsRouter from "./shows";
import bookingsRouter from "./bookings";

const router: IRouter = Router();

router.use(healthRouter);
router.use(showsRouter);
router.use(bookingsRouter);

export default router;
