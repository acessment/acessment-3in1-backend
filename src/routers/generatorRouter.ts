import { Router } from "express";
import {
    generateDiyExercise,
    getGrammarTense,
    getGrammarType,
    generateListeningAudio,
    generateGrammarExercise,
    generateReading,
    generateReadingExercise,
    generateListening,
    generateListeningExercise,
    generateListeningScript,
    generateReadingArticle,
    generatePdf,
    generateCloneExercise,
    generateMarking,
    generateExplanation,
    getUserGenerateTokens,
} from "../controllers/generatorController.js";
import {
    diyExerciseValidator,
    listeningAudioValidator,
    grammarExerciseValidator,
    readingValidator,
    readingExerciseValidator,
    listeningValidator,
    listeningExerciseValidator,
    listeningScriptValidator,
    readingArticleValidator,
    pdfValidator,
    explanationValidator,
    getUserTokensValidator,
} from "../validators/generatorValidator.js";
import { handleValidationErrors } from "../middlewares/validationHandler.js";
import { generatorValidationMiddleware } from "../middlewares/generatorValidationMiddleware.js";
import { tokenCountingMiddleware } from "../middlewares/tokenCountingMiddleware.js";
import multer from "multer";

const router = Router();

// Multiple image upload (PNG/JPG/JPEG only)
export const uploadImages = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB per image
        files: 10, // up to 10 images
    },
    fileFilter: (req, file, callback) => {
        const allowedMimes = ["image/png", "image/jpeg", "image/jpg"];
        if (allowedMimes.includes(file.mimetype)) {
            callback(null, true);
        } else {
            callback(new Error("Invalid file type. Only PNG, JPG and JPEG are allowed."));
        }
    },
});

router.post("/marking/v2", uploadImages.array("files"), generateMarking);
router.post("/pdf", pdfValidator, handleValidationErrors, generatePdf);

//Admin only endpoints
router.post(
    "/diy",
    tokenCountingMiddleware,
    generatorValidationMiddleware,
    diyExerciseValidator,
    handleValidationErrors,
    generateDiyExercise
);

router.get("/grammar/tenses", getGrammarTense);
router.get("/grammar/types", getGrammarType);

router.post(
    "/listening/audio",
    tokenCountingMiddleware,
    generatorValidationMiddleware,
    listeningAudioValidator,
    handleValidationErrors,
    generateListeningAudio
);

router.post(
    "/grammar/exercise",
    tokenCountingMiddleware,
    generatorValidationMiddleware,
    grammarExerciseValidator,
    handleValidationErrors,
    generateGrammarExercise
);

router.post(
    "/reading",
    tokenCountingMiddleware,
    generatorValidationMiddleware,
    readingValidator,
    handleValidationErrors,
    generateReading
);

router.post(
    "/reading/exercise",
    tokenCountingMiddleware,
    generatorValidationMiddleware,
    readingExerciseValidator,
    handleValidationErrors,
    generateReadingExercise
);

router.post(
    "/listening",
    tokenCountingMiddleware,
    generatorValidationMiddleware,
    listeningValidator,
    handleValidationErrors,
    generateListening
);

router.post(
    "/listening/exercise",
    tokenCountingMiddleware,
    generatorValidationMiddleware,
    listeningExerciseValidator,
    handleValidationErrors,
    generateListeningExercise
);

router.post(
    "/listening/script",
    tokenCountingMiddleware,
    generatorValidationMiddleware,
    listeningScriptValidator,
    handleValidationErrors,
    generateListeningScript
);

router.post(
    "/reading/article",
    tokenCountingMiddleware,
    generatorValidationMiddleware,
    readingArticleValidator,
    handleValidationErrors,
    generateReadingArticle
);

router.post(
    "/clone",
    tokenCountingMiddleware,
    generatorValidationMiddleware,
    uploadImages.array("files"),
    generateCloneExercise
);

router.post(
    "/explanation",
    tokenCountingMiddleware,
    generatorValidationMiddleware,
    explanationValidator,
    handleValidationErrors,
    generateExplanation
);

router.get("/tokens", getUserTokensValidator, handleValidationErrors, getUserGenerateTokens);

export const generatorRouter = router;
