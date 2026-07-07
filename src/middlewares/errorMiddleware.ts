import type { Request, Response, NextFunction } from "express";
import logger from "../config/logger.js";
import config from "../config/config.js";

/**
 * Global error handling middleware
 * Captures unhandled errors and provides appropriate responses
 */
export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction): void => {
    // Log the error
    logger.error({ err }, "Unhandled error occurred");

    // Get the status code from the error or default to 500
    const statusCode = err.statusCode || 500;

    // Create the error response
    const errorResponse = {
        message: err.message || "Internal Server Error",
        // Only include error details in development mode
        error: config.nodeEnv === "development" ? err.message : undefined,
        // Include the stack trace in development for debugging
        stack: config.nodeEnv === "development" ? err.stack : undefined,
    };

    // Send the response
    res.status(statusCode).json(errorResponse);
};

/**
 * Not found middleware
 * Handles 404 errors for routes that don't exist
 */
export const notFoundHandler = (req: Request, res: Response, next: NextFunction): void => {
    res.status(404).json({
        message: "Not Found - The requested resource does not exist",
        path: req.originalUrl,
    });
};

export default {
    errorHandler,
    notFoundHandler,
};
