import MongoConnectionManager from "../config/MongoConnectionManager.js";
import { getModels } from "../models/modelFactory.js";
import logger from "../config/logger.js";

/**
 * Increment user's token count for today
 * @param userId - User ID
 * @param tokenCount - Number of tokens to increment (number of axios calls made)
 */
export const incrementUserTokens = async (userId: string, tokenCount: number): Promise<void> => {
    try {
        if (tokenCount <= 0) {
            return;
        }

        const connection = await MongoConnectionManager.getInstance().getConnection();
        const { GenerateRecord } = getModels(connection);

        // Calculate start and end of today
        const now = new Date();
        const startOfDay = new Date(now);
        startOfDay.setHours(0, 0, 0, 0);

        const endOfDay = new Date(now);
        endOfDay.setHours(23, 59, 59, 999);

        // Use atomic increment to avoid race conditions
        await GenerateRecord.findOneAndUpdate(
            {
                userId,
                createdAt: { $gte: startOfDay, $lt: endOfDay },
            },
            {
                $inc: { count: tokenCount },
                $setOnInsert: { userId, createdAt: now },
            },
            {
                upsert: true,
                new: true,
            }
        );

        logger.info(`Incremented ${tokenCount} tokens for user ${userId}`);
    } catch (error) {
        logger.error(`Error incrementing user tokens: ${error}`);
        // Don't throw - we don't want to fail the request if token tracking fails
    }
};
