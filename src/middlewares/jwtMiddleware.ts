import type { Request, Response, NextFunction } from "express";
import logger from "../config/logger.js";
import admin from "firebase-admin";

/**
 * JWT Authentication Middleware
 * This middleware extracts JWT claims from the Authorization header
 * and attaches them to the request object for use in controllers
 */
export const jwtMiddleware = async (req: Request, res: Response, next: NextFunction) => {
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
        logger.error("JWT Middleware Error:" + (error instanceof Error ? error.message : "Unknown error"));
        res.status(401).json({
            error: "Authentication error",
            message: "Failed to process JWT token",
        });
    }
};

/**
 * Role-based authorization middleware factory
 * Creates middleware that checks if user has required roles
 */
export const requireRoles = (roles: string[]) => {
    return (req: Request, res: Response, next: NextFunction): void => {
        if (!req.currentUser) {
            res.status(401).json({
                error: "Authentication required",
                message: "User not authenticated",
            });
            return;
        }

        const userRoles = req.currentUser.roles;
        const hasRequiredRole = roles.some((role) => userRoles.includes(role as any));

        if (!hasRequiredRole) {
            res.status(403).json({
                error: "Insufficient permissions",
                message: `Required roles: ${roles.join(", ")}`,
            });
            return;
        }

        next();
    };
};
