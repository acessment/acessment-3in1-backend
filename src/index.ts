import express from "express";
import bodyParser from "body-parser";
import cors from "cors";
import helmet from "helmet";
import mongoSanitize from "express-mongo-sanitize";
import fs from "fs";
import path from "path";

import corsOptions from "./config/corsConfig.js";
import { authMiddleware } from "./middlewares/authMiddleware.js";
import { errorHandler } from "./middlewares/errorMiddleware.js";
import { timeoutMiddleware } from "./middlewares/timeoutMiddleware.js";
import secureRouter from "./app.js";
import config from "./config/config.js";
import { firebaseService } from "./services/firebaseService.js";
import logger from "./config/logger.js";
import MongoConnectionManager from "./config/MongoConnectionManager.js";
import compression from "compression";
import { setupSwagger } from "./config/swagger.js";
import cookieParser from "cookie-parser";
import { authRouter } from "./routers/authRouter.js";

async function runner() {
    firebaseService.initializeFirebase(); // Initialize Firebase Admin SDK

    // Preconnect known tenants; adjust this list as needed
    await MongoConnectionManager.getInstance().warmUp();
}

// Initialize Express app
const app = express();
const port = config.port;

runner().catch((error) => {
    logger.error("Failed to start server:", error);
    process.exit(1);
});

// Security middleware - CORS must be applied before other middleware
app.use(cors(corsOptions)); // Apply CORS configuration

// Add explicit OPTIONS handler for preflight requests
app.options("*", cors(corsOptions));

// Other security middleware with CORS-friendly configuration

// Helmet security headers
app.use(helmet());
// Strict Content Security Policy for XSS protection
app.use(
    helmet.contentSecurityPolicy({
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            objectSrc: ["'none'"],
            upgradeInsecureRequests: [],
        },
    })
);
// XSS filter header (legacy)
app.use(helmet.xssFilter());

// Adds various HTTP headers for security
app.use(bodyParser.json({ limit: "10mb" }));

app.use(bodyParser.urlencoded({ extended: true }));
// Prevent NoSQL injection
app.use(mongoSanitize());
// Gzip compression
app.use(
    compression({
        threshold: 1024, // 1KB
        level: 6,
        filter: (req, res) => {
            if (req.path === "/health" || req.headers["x-no-compression"]) return false;
            return compression.filter(req, res);
        },
    })
);

app.set("trust proxy", 1); // Trust first proxy

// Apply timeout middleware globally (5 minute timeout)
app.use(timeoutMiddleware(300000));

// Apply rate limiting to all requests
app.use(authMiddleware.apiLimiter);

// Cookies (required for session + double-submit CSRF)
app.use(cookieParser());

// // CSRF protection using double-submit pattern. Skip common auth endpoints that create the session.
// app.use(csrfMiddleware(["/auth/session", "/auth/logout"]));

// Resolve app version from package.json (works in dev and after build)
const pkgPath = path.resolve(process.cwd(), "package.json");
let appVersion = "0.0.0";
try {
    appVersion = JSON.parse(fs.readFileSync(pkgPath, "utf8")).version || appVersion;
} catch {
    // noop
}

app.get("/", (_req, res) => {
    res.json({
        version: appVersion,
        env: process.env.NODE_ENV || "development",
    });
});

// Setup Swagger documentation (development only)
setupSwagger(app);

app.use(cookieParser());

app.get("/health", (req, res) => {
    res.status(200).json({ status: "UP", timestamp: new Date() });
});

app.use("/auth", authRouter);
app.use(authMiddleware.validateAuth);

// Mount all secure routes under /api
app.use("/api", secureRouter);

// Define a catch-all route to handle 404 Not Found
app.use((req, res) => {
    console.log("Unhandled route:", req.originalUrl);
    res.status(404).send("Sorry, can't find that!");
});

// Handle 404 errors for undefined routes and log them
app.use(authMiddleware.logUnhandledRoute);

// Global error handling middleware (should be the last middleware)
app.use(errorHandler);

// Export the Express app for use in a serverless handler
// Start server
const host = process.env.HOST || "0.0.0.0";
app.listen(port, host, () => {
    logger.info(`Server is running in ${config.nodeEnv} mode on http://${host}:${port}`);
    logger.info(`Server is listening on ${host}:${port}`);
});
