import { Router } from "express";
import { clearSession, getSessionInfo } from "../controllers/authController.js";

const router = Router();

router.get("/session", getSessionInfo);

router.post("/logout", clearSession);

export const authRouter = router;
