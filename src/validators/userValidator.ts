import { body } from "express-validator";
import { UserStatusEnum } from "../enums/userStatus.enum.js";

import { param, query } from "express-validator";
import { validateCommaSeparatedOrArray } from "../utils/validationHelper.js";

export const userIdParamValidator = [param("id").isString().withMessage("User ID must be a string")];

export const userSummaryQueryValidator = [
    query("status").optional().isString().withMessage("Status must be a string"),
    query("classGroups")
        .optional()
        .custom((value, { req }) => {
            if (validateCommaSeparatedOrArray(value)) return true;
            throw new Error("classGroups must be a string or array of strings");
        }),
    query("keyword").optional().isString().withMessage("Keyword must be a string"),
    query("grades")
        .optional()
        .custom((value, { req }) => {
            if (validateCommaSeparatedOrArray(value)) return true;
            throw new Error("grades must be a string or array of strings");
        }),
    query("schools")
        .optional()
        .custom((value, { req }) => {
            if (validateCommaSeparatedOrArray(value)) return true;
            throw new Error("schools must be a string or array of strings");
        }),
    query("subscriptions")
        .optional()
        .custom((value, { req }) => {
            if (validateCommaSeparatedOrArray(value)) return true;
            throw new Error("subscriptions must be a string or array of strings");
        }),
];

export const userOptionsQueryValidator = [
    query("classGroupIds")
        .optional()
        .custom((value) => {
            if (validateCommaSeparatedOrArray(value)) return true;
            throw new Error("classGroupIds must be a string or array of strings");
        }),
    query("schoolIds")
        .optional()
        .custom((value) => {
            if (validateCommaSeparatedOrArray(value)) return true;
            throw new Error("schoolIds must be a string or array of strings");
        }),
    query("grades")
        .optional()
        .custom((value) => {
            if (validateCommaSeparatedOrArray(value)) return true;
            throw new Error("grades must be a string or array of strings");
        }),
    query("subscriptions")
        .optional()
        .custom((value) => {
            if (validateCommaSeparatedOrArray(value)) return true;
            throw new Error("subscriptions must be a string or array of strings");
        }),
];

export const userExcelQueryValidator = [
    query("template").optional().isString().withMessage("Template must be a string"),
    query("filter").optional().isString().withMessage("Filter must be a string"),
];
export const createUserValidator = [
    body("username").notEmpty().withMessage("Username is required"),
    body("password")
        .notEmpty()
        .withMessage("Password is required")
        .isLength({ min: 6 })
        .withMessage("Password must be at least 6 characters long"),
    body("school").optional({ nullable: true }).isString().withMessage("Invalid school ID"),
    body("classGroups").optional().isArray().withMessage("Class groups must be an array"),
    body("grade")
        .optional({
            nullable: true,
        })
        .isString()
        .withMessage("Grade must be a string"),
    body("contact")
        .optional({
            nullable: true,
        })
        .isString()
        .withMessage("Contact must be a string"),
    body("roles").optional().isArray().withMessage("Roles must be an array"),
];

export const updateCurrentUserValidator = [
    body("contact")
        .optional({
            nullable: true,
        })
        .isString()
        .withMessage("Contact must be a string"),
    body("grade")
        .optional({
            nullable: true,
        })
        .isString()
        .withMessage("Grade must be a string"),
];

export const updatePasswordValidator = [
    body("newPassword").notEmpty().isString().withMessage("New password is required"),
];

export const updateAdminUserPasswordValidator = [
    body("userId").notEmpty().withMessage("User ID is required"),
    body("newPassword").notEmpty().isString().withMessage("New password is required"),
];

export const updateUserListValidator = [
    body().isArray().withMessage("Request body must be an array of users"),
    body("*.id").notEmpty().withMessage("User ID is required"),
    body("*.school").optional({ nullable: true }).isString().withMessage("Invalid school ID"),
    body("*.grade").optional({ nullable: true }).isString().withMessage("Grade must be a string"),
    body("*.classGroups").optional().isArray().withMessage("Class groups must be an array"),
    body("*.contact")
        .optional({
            nullable: true,
        })
        .isString()
        .withMessage("Contact must be a string"),
    body("*.status").optional().isIn(Object.values(UserStatusEnum)).withMessage("Invalid status"),
];
