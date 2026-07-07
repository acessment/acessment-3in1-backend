import { body, param, query } from "express-validator";
import { validateCommaSeparatedOrArray } from "../utils/validationHelper.js";

export const createHomeworkListValidator = [
    body("*.title").notEmpty().withMessage("Title is required"),
    body("*.category").notEmpty().withMessage("Category is required"),
    body("*.grade").optional().isArray().withMessage("Grade must be an array"),
    body("*.exerciseId").notEmpty().withMessage("Exercise ID is required"),
    body("*.assignedTeacherId").notEmpty().withMessage("Assigned Teacher ID is required"),
    body("*.assignedStudentId").notEmpty().withMessage("Assigned Student ID is required"),
    body("*.expiryDate").isISO8601().toDate().withMessage("Expiry Date must be a valid date"),
    body("*.startDate").optional().isISO8601().toDate().withMessage("Start Date must be a valid date"),
    body("*.username").notEmpty().withMessage("Username is required"),
];

export const deleteHomeworkValidator = [
    body().isArray({ min: 1 }).withMessage("Body must be an array of homework IDs"),
    body("*").isMongoId().withMessage("Each ID must be a valid MongoDB ObjectId"),
];

export const submitMarkingValidator = [
    param("id").isMongoId().withMessage("Homework ID must be a valid MongoDB ObjectId"),
    body("markingJson").notEmpty().withMessage("Marking JSON is required"),
    body("score").isNumeric().withMessage("Score must be a number"),
    body("maxScore").isNumeric().withMessage("Max Score must be a number"),
];

export const getMarkingDetailByIdValidator = [
    param("id").isMongoId().withMessage("Homework ID must be a valid MongoDB ObjectId"),
];

export const getCurrentUserHomeworkSummariesValidator = [
    param("userId").optional().isString().withMessage("User ID must be a string"),
    query("categories").optional().isString().withMessage("Categories must be a string"),
    query("submissionStatus").optional().isString().withMessage("Submission status must be a string"),
    query("startDate").optional({ values: "falsy" }).isISO8601().withMessage("Start date must be a valid date"),
    query("expiryDate").optional({ values: "falsy" }).isISO8601().withMessage("Expiry date must be a valid date"),
    query("keyword").optional().isString().withMessage("Keyword must be a string"),
    query("excludeFutureHomework").optional().isBoolean().withMessage("excludeFutureHomework must be a boolean"),
    query("page").optional().isInt({ min: 0 }).toInt().withMessage("Page must be a non-negative integer"),
    query("limit").optional().isInt({ min: 1, max: 100 }).toInt().withMessage("Limit must be between 1 and 100"),
];

export const getUserHomeworkListValidator = [
    query("startDate").optional({ values: "falsy" }).isISO8601().withMessage("Start date must be a valid date"),
    query("expiryDate").optional({ values: "falsy" }).isISO8601().withMessage("Expiry date must be a valid date"),
    query("page").optional().isInt({ min: 0 }).toInt().withMessage("Page must be a non-negative integer"),
    query("limit").optional().isInt({ min: 1, max: 100 }).toInt().withMessage("Limit must be between 1 and 100"),
];

export const getHomeworkDetailByIdValidator = [
    param("id").isMongoId().withMessage("Homework ID must be a valid MongoDB ObjectId"),
];

export const submitHomeworkValidator = [
    body("homeworkId")
        .notEmpty()
        .withMessage("homeworkId must not be null")
        .isMongoId()
        .withMessage("homeworkId must be a valid MongoDB ObjectId"),
    body("submittedJson").notEmpty().withMessage("submittedJson must not be null"),
    body("markingJson").notEmpty().withMessage("markingJson must not be null"),
    body("score").notEmpty().withMessage("score must not be null").isNumeric().withMessage("score must be a number"),
    body("maxScore")
        .notEmpty()
        .withMessage("maxScore must not be null")
        .isNumeric()
        .withMessage("maxScore must be a number"),
];

export const getAllHomeworkSummariesValidator = [
    query("classGroups")
        .optional()
        .custom((value) => {
            if (validateCommaSeparatedOrArray(value)) return true;
            throw new Error("classGroups must be a string or array of strings");
        }),
    query("keyword").optional().isString().withMessage("Keyword must be a string"),
    query("schools")
        .optional()
        .custom((value) => {
            if (validateCommaSeparatedOrArray(value)) return true;
            throw new Error("schools must be a string or array of strings");
        }),
    query("grades")
        .optional()
        .custom((value) => {
            if (validateCommaSeparatedOrArray(value)) return true;
            throw new Error("grades must be a string or array of strings");
        }),
    query("categories")
        .optional()
        .custom((value) => {
            if (validateCommaSeparatedOrArray(value)) return true;
            throw new Error("categories must be a string or array of strings");
        }),
    query("submissionStatus").optional().isString().withMessage("Submission status must be a string"),
    query("markingStatus").optional().isString().withMessage("Marking status must be a string"),
    query("startDate").optional({ values: "falsy" }).isISO8601().withMessage("Start date must be a valid date"),
    query("expiryDate").optional({ values: "falsy" }).isISO8601().withMessage("Expiry date must be a valid date"),
    query("excludeFutureHomework").optional().isBoolean().withMessage("excludeFutureHomework must be a boolean"),
    query("page").optional().isInt({ min: 0 }).toInt().withMessage("Page must be a non-negative integer"),
    query("size").optional().isInt({ min: 1, max: 100 }).toInt().withMessage("Size must be between 1 and 100"),
];
