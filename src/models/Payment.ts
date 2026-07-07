import type { Document } from "mongoose";
import { Schema, model } from "mongoose";
import { SubscriptionPlanEnum } from "../enums/subscriptionPlan.enum.js";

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

export const paymentSchema = new Schema<IPayment>(
    {
        userId: { type: String, required: true, index: true },
        sessionId: { type: String, required: true },
        subscriptionId: { type: String, default: null, index: true },
        customerId: { type: String, required: true, index: true },
        plan: {
            type: String,
            enum: Object.values(SubscriptionPlanEnum),
            required: true,
        },
        status: {
            type: String,
            enum: Object.values(PaymentStatusEnum),
            default: PaymentStatusEnum.PENDING,
            required: true,
        },
        currentPeriodStart: { type: Date, default: null },
        currentPeriodEnd: { type: Date, default: null },
        cancelAtPeriodEnd: { type: Boolean, default: false },
        canceledAt: { type: Date, default: null },
    },
    {
        timestamps: true,
        toJSON: {
            virtuals: true,
            transform: function (doc, ret) {
                (ret as any).id = String(ret._id);
                delete (ret as any).__v;
                return ret;
            },
        },
        toObject: { virtuals: true },
    }
);

// Indexes for efficient queries
paymentSchema.index({ userId: 1 });
paymentSchema.index({ subscriptionId: 1 });
paymentSchema.index({ customerId: 1 });
paymentSchema.index({ status: 1 });

// Explicitly set collection name to "Payment"
const Payment = model<IPayment>("Payment", paymentSchema, "Payment");

export default Payment;
