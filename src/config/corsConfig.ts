import type { CorsOptions } from "cors";
import config from "./config.js";
import logger from "./logger.js";

/**
 * CORS Configuration - Controls which origins, methods, and headers are allowed for cross-origin requests
 */

// Default CORS options for development
const developmentCors: CorsOptions = {
    origin: (origin, callback) => {
        // Allow requests with no origin (like mobile apps or Postman)
        if (!origin) return callback(null, true);

        // In development, allow all origins
        callback(null, true);
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH", "HEAD"],
    allowedHeaders: [
        "Content-Type",
        "Authorization",
        "X-Requested-With",
        "Origin",
        "Accept",
        "Cache-Control",
        "Pragma",
        "Access-Control-Allow-Origin",
        "Access-Control-Allow-Methods",
        "Access-Control-Allow-Headers",
        "Access-Control-Allow-Credentials",
        "Access-Control-Expose-Headers",
        "Access-Control-Max-Age",
        "X-Custom-Header",
        "Range",
        "If-Range",
        //csrf
        "X-CSRF-Token",
        "X-XSRF-Token",
        "If-Match",
        "If-None-Match",
        "If-Modified-Since",
        "If-Unmodified-Since",
    ],
    exposedHeaders: [
        "Content-Range",
        "X-Content-Range",
        "Access-Control-Allow-Origin",
        "Access-Control-Allow-Methods",
        "Access-Control-Allow-Headers",
    ],
    credentials: true,
    maxAge: 86400, // Cache preflight request for 24 hours
    preflightContinue: false,
    optionsSuccessStatus: 200,
};

// More restrictive CORS options for production
const productionCors: CorsOptions = {
    // Whitelist specific domains in production
    origin: (origin, callback) => {
        // Allow requests with no origin (like mobile apps)
        if (!origin) return callback(null, true);

        const clientDomains = config.clientDomain.split(",").map((domain) => domain.trim());
        if (clientDomains.includes(origin)) {
            callback(null, true);
        } else {
            logger.error(`CORS: Blocked origin: ${origin}`);
            callback(new Error(`CORS: Origin ${origin} not allowed`), false);
        }
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH", "HEAD"],
    allowedHeaders: [
        "Content-Type",
        "Authorization",
        "X-Requested-With",
        "Origin",
        //csrf
        "X-CSRF-Token",
        "X-XSRF-Token",
        "Accept",
        "Cache-Control",
        "Pragma",
        "Access-Control-Allow-Origin",
        "Access-Control-Allow-Methods",
        "Access-Control-Allow-Headers",
        "Access-Control-Allow-Credentials",
    ],
    exposedHeaders: ["Content-Range", "X-Content-Range", "Access-Control-Allow-Origin"],
    credentials: true,
    maxAge: 86400,
    preflightContinue: false,
    optionsSuccessStatus: 200,
};

// Select appropriate CORS config based on environment
export const corsOptions: CorsOptions = config.nodeEnv === "production" ? productionCors : developmentCors;

export default corsOptions;
