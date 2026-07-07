import { body, param } from "express-validator";

export const createSchoolValidator = [body("name").notEmpty().withMessage("Name is required")];

export const getSchoolByIdValidator = [param("id").isMongoId().withMessage("Invalid School ID")];

export const updateSchoolValidator = [
    param("id").isMongoId().withMessage("Invalid School ID"),
    body("name").optional().notEmpty().withMessage("Name is required"),
];

export const deleteSchoolValidator = [param("id").isMongoId().withMessage("Invalid School ID")];
