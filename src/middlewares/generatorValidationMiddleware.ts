import type { NextFunction, Request, Response } from "express";
import { RoleEnum } from "../enums/role.enum.js";
import MongoConnectionManager from "../config/MongoConnectionManager.js";
import logger from "../config/logger.js";
import { getModels } from "../models/modelFactory.js";
import { getUserMaxTokens } from "../utils/tokenLimit.js";

/**
 * Generator Access Control Middleware
 *
 * Converted from Java AOP @Before advice to Express middleware.
 *
 * Logic:
 * 1. Extract userId from JWT token (already validated by authMiddleware)
 * 2. Get user's max tokens based on role and subscription plan
 * 3. Check generation record for today:
 *    - If no record exists, allow access (first time today)
 *    - If record exists and count < maxTokens, allow access
 *    - If record exists and count >= maxTokens, reject with 403
 */
export const generatorValidationMiddleware = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        // Get userId from token (set by authMiddleware)
        const userId = req.currentUser?.userId;

        if (!userId) {
            res.status(401).json({
                error: "Authentication required",
                message: "User ID not found in token",
            });
            return;
        }

        const userRoles = req.currentUser?.roles || [];

        // Get user's max tokens based on role and subscription plan
        const maxTokens = await getUserMaxTokens(userId, userRoles);

        // Get connection-scoped model
        const connection = await MongoConnectionManager.getInstance().getConnection();
        const { GenerateRecord } = getModels(connection);

        // Check generation record for today (yesterday to tomorrow range to match Java logic)
        const now = new Date();
        const startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 1); // minus 1 day
        const endDate = new Date(now);
        endDate.setDate(endDate.getDate() + 1); // plus 1 day

        const generateRecord = await GenerateRecord.findOne({
            userId,
            createdAt: { $gte: startDate, $lt: endDate },
        });

        // If no record exists, allow access (first generation today)
        if (!generateRecord) {
            next();
            return;
        }

        // Check if user has reached their daily limit
        if (generateRecord.count < maxTokens) {
            next();
            return;
        }

        // User has reached their daily limit
        res.status(403).json({
            error: "Forbidden",
            message: "User has no permission to access this resource",
            details: `Daily generation limit reached (${maxTokens} tokens)`,
        });
    } catch (error) {
        logger.error(`Generator validation middleware error: ${error}`);
        res.status(500).json({
            error: "Internal server error",
            message: "Failed to validate generator access",
        });
    }
};
