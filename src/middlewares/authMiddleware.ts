import type { Request, Response, NextFunction } from "express";
import logger from "../config/logger.js";
import type { InstEnum } from "../enums/inst.enum.js";
import type { RoleEnum } from "../enums/role.enum.js";
import admin from "firebase-admin";

import rateLimit from "express-rate-limit";

// Rate limiting middleware for API protection
export const apiLimiter = rateLimit({
    windowMs: 5 * 60 * 1000, // 5 minutes
    max: 9999, // Limit each IP to 9999 requests per windowMs
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
    message: "Too many requests, please try again later.",
});
// Interface for JWT claims
export interface JWTClaims {
    user_id: string;
    institutionId: InstEnum;
    roles: RoleEnum[];
}

// Middleware to validate authentication
export const validateAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        logger.info("request uri: " + req.path);
        // Extract user claims from JWT token
        const token = req.headers.authorization?.substring(7); // Remove "Bearer " prefix

        if (!token) {
            res.status(401).json({
                error: "Authentication failed",
                message: "Missing JWT token",
            });
            return;
        }

        // Verify and decode token
        const decodedToken = await admin.auth().verifyIdToken(token);

        // Attach connection and user info to request
        req.currentUser = {
            userId: decodedToken.user_id,
            roles: decodedToken.roles || [],
            institutionId: decodedToken.institutionId || null,
        };

        next();
    } catch (error) {
        logger.error({ err: error }, "Authentication error");
        res.status(401).json({ message: "Invalid or expired session" });
    }
};

// Middleware to check user roles
export const hasRole = (roles: RoleEnum[]) => {
    return (req: Request, res: Response, next: NextFunction): void => {
        try {
            // Check if user exists in request (added by validateAuth)
            if (!req.currentUser) {
                res.status(401).json({ message: "Authentication required" });
                return;
            }

            // Extract user roles from token claims
            const userRoles = req.currentUser.roles || [];

            // Check if user has any of the required roles
            const hasRequiredRole = roles.some((role) => userRoles.includes(role.toString() as RoleEnum));

            if (!hasRequiredRole) {
                res.status(403).json({ message: "Insufficient permissions" });
                return;
            }

            next();
        } catch (error) {
            logger.error({ err: error }, "Role validation error");
            res.status(500).json({ message: "Error validating permissions" });
        }
    };
};

// Middleware to log unhandled routes (404)
export const logUnhandledRoute = (req: Request, res: Response, next: NextFunction) => {
    logger.warn({ method: req.method, url: req.originalUrl }, "Unhandled route (404)");
    res.status(404).json({ message: "Route not found" });
};

export const authMiddleware = {
    apiLimiter,
    validateAuth,
    hasRole,
    logUnhandledRoute,
};

export default authMiddleware;
