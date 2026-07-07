import { body, param } from "express-validator";

/**
 * Validator for creating checkout session
 */
export const createCheckoutValidator = [
    body("userId").notEmpty().withMessage("User ID is required").isMongoId().withMessage("Invalid user ID format"),
    body("priceId").notEmpty().withMessage("Price ID is required").isString().withMessage("Price ID must be a string"),
    body("plan")
        .notEmpty()
        .withMessage("Plan is required")
        .isIn(["FREE", "BASIC", "PRO", "ENTERPRISE"])
        .withMessage("Invalid subscription plan"),
];

/**
 * Validator for userId parameter
 */
export const userIdParamValidator = [
    param("userId").notEmpty().withMessage("User ID is required").isMongoId().withMessage("Invalid user ID format"),
];

/**
 * Validator for getting user subscription plans
 */
export const getUserSubscriptionValidator = [
    param("userId").notEmpty().withMessage("User ID is required").isMongoId().withMessage("Invalid user ID format"),
];

/**
 * Validator for creating portal session
 */
export const createPortalValidator = [
    param("userId").notEmpty().withMessage("User ID is required").isMongoId().withMessage("Invalid user ID format"),
];

/**
 * Validator for downloading invoice
 */
export const downloadInvoiceValidator = [
    param("userId").notEmpty().withMessage("User ID is required").isMongoId().withMessage("Invalid user ID format"),
];

/**
 * Validator for getting user payment
 */
export const getUserPaymentValidator = [
    param("userId").notEmpty().withMessage("User ID is required").isMongoId().withMessage("Invalid user ID format"),
];

/**
 * Validator for canceling subscription
 */
export const cancelSubscriptionValidator = [
    param("userId").notEmpty().withMessage("User ID is required").isMongoId().withMessage("Invalid user ID format"),
];
