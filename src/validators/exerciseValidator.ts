import { body, param, query, type ValidationChain } from "express-validator";
import { Category } from "../enums/category.enum.js";
import { Grade } from "../enums/grade.enum.js";
import { validateCommaSeparatedEnum } from "../utils/validationHelper.js";
export const createExerciseValidator = [
    body("title").notEmpty().withMessage("Title is required"),
    body("grade").isArray().withMessage("Grade must be an array"),
    body("category")
        .notEmpty()
        .withMessage("Category is required")
        .isIn(Object.values(Category))
        .withMessage("Invalid category"),
    body("content").notEmpty().withMessage("Content is required"),
    body("welcomeExercise").isBoolean().withMessage("Welcome exercise must be a boolean"),
    body("thumbnailSrc").notEmpty().withMessage("Thumbnail is required"),
    body("audioSrc")
        .if(body("category").equals(Category.LISTENING))
        .notEmpty()
        .withMessage("Audio is required for listening exercises"),
];

export const updateExerciseValidator = [
    body("title").notEmpty().withMessage("Title is required"),
    body("grade").isArray().withMessage("Grade must be an array"),
    body("category")
        .notEmpty()
        .withMessage("Category is required")
        .isIn(Object.values(Category))
        .withMessage("Invalid category"),
    body("content").notEmpty().withMessage("Content is required"),
    body("welcomeExercise").isBoolean().withMessage("Welcome exercise must be a boolean"),
    body("audioSrc").if(body("category").equals(Category.LISTENING)).optional(),
];

// Get exercises with filters validator
export const getExercisesValidator: ValidationChain[] = [
    query("categories")
        .optional()
        .custom((value) => validateCommaSeparatedEnum(value, Category))
        .withMessage("Invalid category value"),
    query("grades")
        .optional()
        .custom((value) => validateCommaSeparatedEnum(value, Grade))
        .withMessage("Invalid grade value"),
    query("createdStartedAt")
        .optional({ values: "falsy" })
        .isISO8601()
        .withMessage("Invalid date format for createdStartedAt")
        .toDate(),
    query("createdEndedAt")
        .optional({ values: "falsy" })
        .isISO8601()
        .withMessage("Invalid date format for createdEndedAt")
        .toDate()
        .custom((endDate, { req }) => {
            if (req.query?.createdStartedAt && endDate) {
                const startDate = new Date(req.query.createdStartedAt as string);
                return startDate <= endDate;
            }
            return true;
        })
        .withMessage("createdEndedAt must be after or equal to createdStartedAt"),
    query("keyword").optional().trim().isString().withMessage("Keyword must be a string"),
    query("welcomeExercise")
        .optional()
        .isIn(["true", "false"])
        .withMessage("welcomeExercise must be 'true' or 'false'"),
    query("page").optional().isInt({ min: 0 }).withMessage("Page must be a non-negative integer").toInt().default(0),
    query("size")
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage("Size must be between 1 and 100")
        .toInt()
        .default(10),
];

// Get exercise by ID validator
export const getExerciseByIdValidator: ValidationChain[] = [
    param("id").notEmpty().withMessage("Exercise ID is required").isMongoId().withMessage("Invalid exercise ID format"),
];

// Delete exercise validator
export const deleteExerciseValidator: ValidationChain[] = [
    param("id").notEmpty().withMessage("Exercise ID is required").isMongoId().withMessage("Invalid exercise ID format"),
];

// Delete multiple exercises validator
export const deleteExercisesValidator: ValidationChain[] = [
    body("exerciseIds")
        .isArray({ min: 1 })
        .withMessage("At least one exercise ID is required")
        .custom((ids: string[]) => {
            if (ids.length > 50) {
                throw new Error("Cannot delete more than 50 exercises at once");
            }
            return ids.every((id) => /^[0-9a-fA-F]{24}$/.test(id));
        })
        .withMessage("Invalid exercise ID format"),
];
