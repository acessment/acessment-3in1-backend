import { body, query } from "express-validator";

export const diyExerciseValidator = [body("prompt").notEmpty().withMessage("Prompt is required")];

export const listeningAudioValidator = [
    body("script").notEmpty().withMessage("script is required"),
    body("gender")
        .notEmpty()
        .withMessage("gender is required")
        .isArray()
        .withMessage("gender must be an array of strings"),
    body("speed")
        .notEmpty()
        .withMessage("speed is required")
        .isFloat({ min: 0.5, max: 2.0 })
        .withMessage("speed must be between 0.5 and 2.0"),
    body("intro").optional().isBoolean().withMessage("intro must be boolean"),
];

export const grammarExerciseValidator = [
    body("selected_exercise_id")
        .notEmpty()
        .withMessage("Exercise Template is required")
        .isNumeric()
        .withMessage("Exercise Template must be a number"),
    body("prompt").optional().isString(),
    body("remarks").optional().isString(),
    body("tenses").optional().isArray().withMessage("Tenses must be an array of strings"),
    body("totalNumOfQ")
        .notEmpty()
        .withMessage("totalNumOfQ is required")
        .isNumeric()
        .withMessage("totalNumOfQ must be a number"),
    body("hasExample").optional().isBoolean().withMessage("hasExample must be boolean"),
];

export const readingValidator = [
    body("prompt").notEmpty().withMessage("Prompt cannot be null"),
    body("model")
        .notEmpty()
        .withMessage("Model cannot be null")
        .matches(/^(sonar|gpt-4o)$/)
        .withMessage("Model is not valid"),
    body("word_count")
        .notEmpty()
        .withMessage("word_count cannot be null")
        .isNumeric()
        .withMessage("word_count must be a number"),
    body("level")
        .notEmpty()
        .withMessage("Level cannot be null")
        .matches(/^(P1_P3|P4_P6|S1_S3|S4_S6)$/)
        .withMessage("Level is not valid"),
    body("hasFitB")
        .not()
        .isEmpty()
        .withMessage("hasFitB is required")
        .isBoolean()
        .withMessage("hasFitB must be boolean"),
    body("hasSQ").not().isEmpty().withMessage("hasSQ is required").isBoolean().withMessage("hasSQ must be boolean"),
    body("hasTFNG")
        .not()
        .isEmpty()
        .withMessage("hasTFNG is required")
        .isBoolean()
        .withMessage("hasTFNG must be boolean"),
    body("totalNumOfQ").notEmpty().withMessage("numOfQ is required").isNumeric().withMessage("numOfQ must be a number"),
    body("article").optional().isString(),
];

export const readingExerciseValidator = [
    body("title").notEmpty().withMessage("title is required"),
    body("article").notEmpty().withMessage("article is required"),
    body("hasFitB")
        .not()
        .isEmpty()
        .withMessage("hasFitB is required")
        .isBoolean()
        .withMessage("hasFitB must be boolean"),
    body("hasSQ").not().isEmpty().withMessage("hasSQ is required").isBoolean().withMessage("hasSQ must be boolean"),
    body("hasTFNG")
        .not()
        .isEmpty()
        .withMessage("hasTFNG is required")
        .isBoolean()
        .withMessage("hasTFNG must be boolean"),
    body("level")
        .notEmpty()
        .withMessage("level is required")
        .matches(/^(P1_P3|P4_P6|S1_S3|S4_S6)$/)
        .withMessage("level is not valid"),
    body("totalNumOfQ").notEmpty().withMessage("numOfQ is required").isNumeric().withMessage("numOfQ must be a number"),
];

export const listeningValidator = [
    body("prompt").notEmpty().withMessage("prompt is required"),
    body("model").notEmpty().withMessage("model is required"),
    body("word_count")
        .notEmpty()
        .withMessage("word_count is required")
        .isNumeric()
        .withMessage("word_count must be a number"),
    body("gender")
        .notEmpty()
        .withMessage("gender is required")
        .isArray()
        .withMessage("gender must be an array of strings"),
    body("speed")
        .notEmpty()
        .withMessage("speed is required")
        .isFloat({ min: 0.5, max: 2.0 })
        .withMessage("speed must be between 0.5 and 2.0"),
    body("level").notEmpty().withMessage("level is required"),
    body("intro").optional().isBoolean().withMessage("intro must be boolean"),
    body("script").optional().isString(),
];

export const listeningExerciseValidator = [
    body("script").notEmpty().withMessage("Script is required"),
    body("level").notEmpty().withMessage("Level is required"),
];

export const listeningScriptValidator = [
    body("prompt").optional().isString(),
    body("model").optional().isString(),
    body("word_count").optional().isNumeric().withMessage("word_count must be a number"),
    body("level").optional().isString(),
];

export const readingArticleValidator = [
    body("prompt").optional().isString(),
    body("model").optional().isString(),
    body("word_count").optional().isNumeric().withMessage("word_count must be a number"),
    body("level").optional().isString(),
];

export const explanationValidator = [
    body("question").notEmpty().isString().withMessage("Question is required"),
    body("context").notEmpty().isString().withMessage("Context is required"),
];

export const pdfValidator = [body("exercise_json").notEmpty().withMessage("Exercise JSON is required")];

export const getUserTokensValidator = [
    query("date").optional().isISO8601().withMessage("Date must be in ISO 8601 format"),
];
