import type { NextFunction, Request, Response } from "express";
import { incrementUserTokens } from "../services/tokenTrackingService.js";
import logger from "../config/logger.js";

/**
 * Token Counting Middleware
 *
 * Intercepts response to count actual axios calls made after controller execution.
 * Reads req.tokenCount set by generatorService.sendRequest()
 *
 * Logic:
 * 1. Applied BEFORE controller in middleware chain
 * 2. Intercepts res.json() to execute AFTER controller completes
 * 3. Skip if user is ADMIN (admins don't consume tokens)
 * 4. Skip if no tokens were consumed (GET requests, errors)
 * 5. Increment user's token count in database
 *
 * Note: Although applied before the controller, the actual token counting
 * happens after the controller executes via res.json() interception
 */
export const tokenCountingMiddleware = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Store original json method
    const originalJson = res.json.bind(res);

    // Override res.json to intercept successful responses
    res.json = function (body: any) {
        // Only count tokens on successful responses (2xx status codes)
        if (res.statusCode >= 200 && res.statusCode < 300) {
            const userId = req.currentUser?.userId;
            const userRoles = req.currentUser?.roles || [];
            const tokenCount = (req as any).tokenCount || 0;

            // Skip token counting for admin users
            if (userRoles.includes("ADMIN")) {
                logger.info(`Admin user ${userId} - skipping token counting`);
                return originalJson(body);
            }

            // Increment tokens if any were consumed
            if (userId && tokenCount > 0) {
                // Don't await - fire and forget to not delay response
                incrementUserTokens(userId, tokenCount).catch((error) => {
                    logger.error(`Failed to increment tokens for user ${userId}: ${error}`);
                });

                logger.info(`User ${userId} consumed ${tokenCount} tokens`);
            }
        }

        return originalJson(body);
    };

    next();
};
