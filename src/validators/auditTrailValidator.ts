import { query } from "express-validator";

export const getAuditTrailSummariesValidator = [
    query("entityTypes").optional().isString().withMessage("Entity types must be a string"),
    query("studentIds").optional().isString().withMessage("Student IDs must be a string"),
    query("startDate").optional({ values: "falsy" }).isISO8601().withMessage("Start date must be a valid date"),
    query("endDate").optional({ values: "falsy" }).isISO8601().withMessage("End date must be a valid date"),
    query("keyword").optional().isString().withMessage("Keyword must be a string"),
    query("page").optional().isInt({ min: 0 }).toInt().withMessage("Page must be a non-negative integer"),
    query("size").optional().isInt({ min: 1, max: 100 }).toInt().withMessage("Size must be between 1 and 100"),
];
