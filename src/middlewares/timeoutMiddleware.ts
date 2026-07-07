import type { Request, Response, NextFunction } from "express";
import logger from "../config/logger.js";

/**
 * Enhanced timeout middleware that provides AbortSignal for cancellable operations
 *
 * Usage in controllers:
 * ```typescript
 * const result = await Model.find(query).maxTimeMS(req.timeoutRemaining);
 * if (req.abortSignal?.aborted) throw new Error('Request cancelled');
 * ```
 *
 * @param timeoutMs - Timeout in milliseconds (default: 300000ms = 5min)
 */
export const timeoutMiddleware = (timeoutMs: number = 300000) => {
    return (req: Request, res: Response, next: NextFunction) => {
        const startTime = Date.now();
        const abortController = new AbortController();

        // Add abort signal and timeout info to request for controllers to use
        (req as any).abortSignal = abortController.signal;
        (req as any).timeoutRemaining = timeoutMs;
        (req as any).startTime = startTime;

        const timeout = setTimeout(() => {
            if (!res.headersSent) {
                const duration = Date.now() - startTime;
                logger.warn(
                    {
                        method: req.method,
                        path: req.path,
                        query: req.query,
                        duration,
                    },
                    `Request timeout after ${duration}ms: ${req.method} ${req.path}`
                );

                // Abort any ongoing operations that support AbortSignal
                abortController.abort();

                res.status(408).json({
                    error: "Request Timeout",
                    message: `Request took too long to process (>${timeoutMs}ms)`,
                });
            }
        }, timeoutMs);

        // Clear timeout and abort controller when response completes
        const cleanup = () => {
            clearTimeout(timeout);
            // Don't abort if response completed successfully
            if (!abortController.signal.aborted) {
                abortController.abort();
            }
        };

        res.on("finish", cleanup);
        res.on("close", cleanup);

        // Log if client disconnects early
        req.on("close", () => {
            if (!res.headersSent) {
                const duration = Date.now() - startTime;
                logger.warn(`Client disconnected after ${duration}ms: ${req.method} ${req.path}`);
                abortController.abort();
            }
        });

        next();
    };
};
