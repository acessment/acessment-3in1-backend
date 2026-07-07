import config from "../config/config.js";
import { PaymentStatusEnum } from "../enums/paymentStatus.enum.js";
import type { ISubscription } from "../models/User.js";

export const ACTIVE_STATUSES: PaymentStatusEnum[] = [
    PaymentStatusEnum.ACTIVE,
    PaymentStatusEnum.TRIALING,
    PaymentStatusEnum.WTS_PAID,
];

export const PLAN_MAPPING = [
    { productId: config.premiumPlanId, name: "PREMIUM" },
    { productId: config.plusPlanId, name: "PLUS" },
    { productId: config.threeInOnePlanId, name: "3-IN-1" },
] as const;

export const getUserSubscriptionPlanName = (subscription?: ISubscription): string[] => {
    if (!subscription || !ACTIVE_STATUSES.includes(subscription.status)) {
        return [];
    }

    return PLAN_MAPPING.filter((plan) => subscription.productIds.includes(plan.productId)).map((plan) => plan.name);
};
