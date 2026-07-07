import { body, param } from "express-validator";

export const createCompanySettingValidator = [
    body("description").optional().isString(),
    body("footerText").optional().isString(),
    body("iconBase64").optional().isString(),
];

export const updateCompanySettingValidator = [
    param("institutionId").isMongoId().withMessage("institutionId must be a valid MongoDB ID"),
    body("description").optional().isString(),
    body("footerText").optional().isString(),
    body("iconBase64").optional().isString(),
];

export const deleteCompanySettingValidator = [
    param("institutionId").isMongoId().withMessage("institutionId must be a valid MongoDB ID"),
];
