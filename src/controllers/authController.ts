import type { Request, Response } from "express";
import { firebaseService } from "../services/firebaseService.js";
import config from "../config/config.js";
import logger from "../config/logger.js";

export const getSessionInfo = async (req: Request, res: Response) => {
    try {
        const sessionCookie = req.cookies.authorization || req.cookies.session;
        if (!sessionCookie) return res.status(401).json({ error: "No session" });

        // //validate crsf
        const csrfCookie = req.cookies.csrf;
        const csrfHeader = req.header("x-csrf-token") || req.header("x-xsrf-token");
        if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
            return res.status(403).json({ error: "Invalid CSRF token" });
        }

        const decodedToken = await firebaseService.validateFirebaseSessionCookie(sessionCookie);

        // Create a short-lived custom token that client can exchange for an ID token
        // Client should call `signInWithCustomToken` to obtain an ID token and initialize firebase client SDK
        const customToken = await firebaseService.createFirebaseCustomToken(decodedToken.sub, {
            // include useful claims (avoid sensitive data)
            ...((decodedToken as any).institutionId ? { institutionId: (decodedToken as any).institutionId } : {}),
            ...((decodedToken as any).roles ? { roles: (decodedToken as any).roles } : {}),
        });

        res.json({
            token: customToken,
            uid: decodedToken.uid
        });
    } catch (error) {
        console.error("Failed to get session info:", error);
        res.status(401).json({ error: "Invalid session" });
    }
};

export const clearSession = async (req: Request, res: Response) => {
    try {
        const sessionCookie = req.cookies?.session;
        if (sessionCookie) {
            // Invalidate the session cookie in Firebase
            await firebaseService.clearFirebaseSessionCookie(sessionCookie);
        }
        res.clearCookie("session", {
            path: "/",
            domain: process.env.NODE_ENV === "production" ? config.sessionDomain : undefined,
        });
        res.clearCookie("csrf");

        res.json({ success: true });
    } catch (err) {
        logger.error("Logout Error:" + (err instanceof Error ? err.message : "Unknown error"));
        res.status(500).json({ error: "Failed to logout" });
    }
};
