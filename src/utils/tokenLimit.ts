import type { Connection } from "mongoose";
import { PaymentStatusEnum } from "../enums/paymentStatus.enum.js";
import config from "../config/config.js";
import { getModels } from "../models/modelFactory.js";
import MongoConnectionManager from "../config/MongoConnectionManager.js";

// Token limits configuration
export const TOKEN_LIMITS = {
    ADMIN: 10000,
    PREMIUM: 10000,
    PLUS: 50,
    FREE: 10,
} as const;


/**
 * Get max tokens for a user based on their role and subscription plan
 * Reads from embedded payment info in User collection
 * @param userId - User ID
 * @param roles - User roles array
 * @returns Maximum tokens allowed for the user
 */
export const getUserMaxTokens = async (userId: string, roles: string[]): Promise<number> => {
    // Admin users get unlimited tokens
    if (roles.includes("ADMIN")) {
        return TOKEN_LIMITS.ADMIN;
    }

    // Get connection-scoped model
    const connection = await MongoConnectionManager.getInstance().getConnection();
    const { User } = getModels(connection);

    // Read embedded payment from User document
    const user = await User.findById(userId);
    const subscriptions = user?.subscriptions || [];

    // Check for premium subscription first (higher priority)
    const hasPremiumSubscription = subscriptions.some((sub) =>
        [PaymentStatusEnum.ACTIVE, PaymentStatusEnum.TRIALING, PaymentStatusEnum.WTS_PAID].includes(sub.status) &&
        sub.productIds.includes(config.premiumPlanId)
    );

    if (hasPremiumSubscription) {
        return TOKEN_LIMITS.PREMIUM;
    }

    // Check for plus subscription
    const hasPlusSubscription = subscriptions.some((sub) =>
        [PaymentStatusEnum.ACTIVE, PaymentStatusEnum.TRIALING, PaymentStatusEnum.WTS_PAID].includes(sub.status) &&
        sub.productIds.includes(config.plusPlanId)
    );

    if (hasPlusSubscription) {
        return TOKEN_LIMITS.PLUS;
    }
    // Default to free tier if no active subscription
    return TOKEN_LIMITS.FREE;
};
