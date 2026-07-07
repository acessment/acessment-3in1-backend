import type { SubscriptionPlanEnum } from "../enums/subscriptionPlan.enum.js";

export enum PaymentStatusEnum {
    PENDING = "PENDING", // Checkout session created, payment not completed
    ACTIVE = "ACTIVE", // Payment successful, subscription active
    PAST_DUE = "PAST_DUE", // Payment failed, subscription past due
    CANCELED = "CANCELED", // Subscription canceled
    INCOMPLETE = "INCOMPLETE", // Initial payment failed
    INCOMPLETE_EXPIRED = "INCOMPLETE_EXPIRED", // Payment not completed in time
    TRIALING = "TRIALING", // In trial period
    UNPAID = "UNPAID", // Payment failed after retries
    WTSPAID = "WTS_PAID", // Special status for WhatsApp payments
}

export interface IPayment extends Document {
    id: string;
    userId: string;
    sessionId: string;
    subscriptionId: string | null;
    customerId: string;
    plan: SubscriptionPlanEnum;
    status: PaymentStatusEnum;
    currentPeriodStart: Date | null;
    currentPeriodEnd: Date | null;
    cancelAtPeriodEnd: boolean;
    canceledAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}
