import { body, param } from "express-validator";

export const createClassGroupValidator = [body("name").notEmpty().withMessage("Name is required")];

export const getClassGroupByIdValidator = [param("id").isMongoId().withMessage("Invalid ClassGroup ID")];

export const updateClassGroupValidator = [
    param("id").isMongoId().withMessage("Invalid ClassGroup ID"),
    body("name").optional().notEmpty().withMessage("Name is required"),
];

export const deleteClassGroupValidator = [param("id").isMongoId().withMessage("Invalid ClassGroup ID")];
