import mongoose from "mongoose";
import logger from "./logger.js";
import config from "./config.js";
import { syncAdminClaims } from "../utils/syncAdminClaims.js";

class MongoConnectionManager {
    private static instance: MongoConnectionManager;
    private connection?: mongoose.Connection;
    private isConnecting = false;

    private constructor() {}

    public static getInstance(): MongoConnectionManager {
        if (!MongoConnectionManager.instance) {
            MongoConnectionManager.instance = new MongoConnectionManager();
        }
        return MongoConnectionManager.instance;
    }

    /**
     * Initialize the connection to MongoDB
     */
    private async initializeConnection(): Promise<mongoose.Connection> {
        if (this.connection?.readyState === 1) {
            return this.connection;
        }

        if (this.isConnecting) {
            // Wait for existing connection attempt
            while (this.isConnecting) {
                await new Promise((resolve) => setTimeout(resolve, 100));
            }
            return this.connection!;
        }

        this.isConnecting = true;

        try {
            const isProd = config.nodeEnv === "production";

            // Connect to MongoDB server with database name
            this.connection = await mongoose
                .createConnection(config.mongodbUri, {
                    // Connection pool settings
                    maxPoolSize: 20,
                    minPoolSize: 5,
                    maxIdleTimeMS: 30000,

                    // Timeouts
                    serverSelectionTimeoutMS: 20000,
                    socketTimeoutMS: 30000, // Reduced from 60s to prevent connection pool saturation

                    // Performance settings
                    autoIndex: !isProd,
                    autoCreate: !isProd,
                    family: 4,
                    dbName: config.mongodbDatabase,

                    // Buffer settings - keep true to handle model initialization
                    bufferCommands: true,
                })
                .asPromise();

            // Setup connection event handlers
            this.setupConnectionHandlers();

            logger.info(`MongoDB connection established to ${config.mongodbUri} [${config.nodeEnv} environment]`);
            return this.connection;
        } catch (error) {
            logger.error("Failed to establish MongoDB connection");
            logger.error(error);
            throw error;
        } finally {
            this.isConnecting = false;
        }
    }

    /**
     * Get database connection
     */
    public async getConnection(): Promise<mongoose.Connection> {
        // Ensure connection exists
        if (!this.connection || this.connection.readyState !== 1) {
            await this.initializeConnection();
        }

        return this.connection!;
    }

    /**
     * Get all active database connections
     * Used for webhook processing across all institutions
     */
    public getAllConnections(): mongoose.Connection[] {
        if (this.connection && this.connection.readyState === 1) {
            return [this.connection];
        }
        return [];
    }

    /**
     * Warm up connection and initialize models
     */
    public async warmUp(): Promise<void> {
        // Initialize connection
        const connection = await this.initializeConnection();

        try {
            // Pre-initialize models for better performance
            for (const model of Object.values(connection.models)) {
                model.init().catch((e: any) => logger.warn(`Model init warning: ${e?.message || e}`));
            }

            // Run post-connect warmup tasks
            await syncAdminClaims();
            logger.info("Database warm-up completed");
        } catch (error) {
            logger.error("Warm-up failed");
            logger.error(error);
        }
    }

    /**
     * Setup connection event handlers
     */
    private setupConnectionHandlers(): void {
        if (!this.connection) return;

        this.connection.on("error", (error) => {
            logger.error("MongoDB connection error");
            logger.error(error);
        });

        this.connection.on("disconnected", () => {
            logger.warn("MongoDB connection disconnected");
        });

        this.connection.on("reconnected", () => {
            logger.info("MongoDB connection reconnected");
        });

        this.connection.on("close", () => {
            logger.info("MongoDB connection closed");
            this.connection = undefined;
        });

        // Setup debug logging if in development
        if (config.nodeEnv === "development") {
            mongoose.set("debug", (collectionName: string, method: string, query: any, doc?: any) => {
                const timestamp = new Date().toISOString();
                logger.debug(`🔍 MongoDB [${timestamp}] ${collectionName}.${method}(${JSON.stringify(query)})`);
            });
        }
    }

    /**
     * Get connection statistics
     */
    public getStats() {
        return {
            connectionState: this.connection?.readyState || 0,
            isConnecting: this.isConnecting,
        };
    }

    /**
     * Gracefully close connection
     */
    public async closeAllConnections(): Promise<void> {
        logger.info("Closing MongoDB connection...");

        if (this.connection) {
            await this.connection.close();
            this.connection = undefined;
        }

        logger.info("MongoDB connection closed");
    }

    /**
     * Health check for monitoring
     */
    public async healthCheck(): Promise<boolean> {
        try {
            const connection = this.connection;
            if (!connection || connection.readyState !== 1 || !connection.db) {
                return false;
            }

            // Simple ping to verify connection
            await connection.db.admin().ping();
            return true;
        } catch (error) {
            logger.error("MongoDB health check failed");
            logger.error(error);
            return false;
        }
    }
}

export default MongoConnectionManager;
