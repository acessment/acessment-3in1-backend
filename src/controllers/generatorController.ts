import type { Request, Response } from "express";
import { encryptJson, decryptJson, sendRequest, sendWindmillRequest } from "../services/generatorService.js";
import type {
    CloneExerciseRequest,
    DiyRequest,
    ExplanationRequest,
    GeneratePdfRequest,
    GrammarExerciseRequest,
    ListeningAudioRequest,
    ListeningExerciseDtoRequest,
    ListeningExerciseRequest,
    ListeningScriptRequest,
    MarkingRequest,
    ReadingArticleRequest,
    ReadingExerciseDtoRequest,
    ReadingExerciseRequest,
} from "../types/generatorTypes.js";
import logger from "../config/logger.js";
import { imageToDataUri } from "../utils/imageToDataUri.js";
import { getUserMaxTokens } from "../utils/tokenLimit.js";
import MongoConnectionManager from "../config/MongoConnectionManager.js";
import { getModels } from "../models/modelFactory.js";
import { PaymentStatusEnum } from "../enums/paymentStatus.enum.js";
import config from "../config/config.js";

// Exercise generation helper functions
const generateDiyExerciseHelper = async (diyRequest: DiyRequest, req: Request): Promise<any> => {
    if (diyRequest.internet) {
        diyRequest.internet = false;
        return sendWindmillRequest(diyRequest.prompt);
    } else {
        const url = "/generate/diy";
        const method = "POST";
        return sendRequest(url, method, diyRequest, req);
    }
};

const generateCloneExerciseHelper = async (cloneRequest: CloneExerciseRequest, req: Request): Promise<any> => {
    const url = "/generate/clone";
    const method = "POST";
    return sendRequest(url, method, cloneRequest, req);
};

const generateMarkingHelper = async (markingRequest: MarkingRequest, req: Request): Promise<any> => {
    const url = "/marking/v2";
    const method = "POST";
    return sendRequest(url, method, markingRequest, req);
};

const generateReadingArticleHelper = async (
    readingArticleRequest: ReadingArticleRequest,
    req: Request
): Promise<any> => {
    const url = "/generate/reading/article";
    const method = "POST";
    return sendRequest(url, method, readingArticleRequest, req);
};

const generateReadingExerciseHelper = async (
    readingExerciseRequest: ReadingExerciseRequest,
    req: Request
): Promise<any> => {
    const url = "/generate/reading/exercise";
    const method = "POST";
    return sendRequest(url, method, readingExerciseRequest, req);
};

const generateListeningScriptHelper = async (
    listeningScriptRequest: ListeningScriptRequest,
    req: Request
): Promise<any> => {
    const url = "/generate/listening/script";
    const method = "POST";
    return sendRequest(url, method, listeningScriptRequest, req);
};

const generateListeningExerciseHelper = async (
    listeningExerciseRequest: ListeningExerciseRequest,
    req: Request
): Promise<any> => {
    const url = "/generate/listening/exercise";
    const method = "POST";
    return sendRequest(url, method, listeningExerciseRequest, req);
};

const generateListeningAudioHelper = async (
    listeningAudioRequest: ListeningAudioRequest,
    req: Request
): Promise<any> => {
    const url = "/generate/listening/audio";
    const method = "POST";
    return sendRequest(url, method, listeningAudioRequest, req);
};

const getGrammarTensesHelper = async (req: Request): Promise<any> => {
    const url = "/generate/grammar/tenses";
    const method = "GET";
    return sendRequest(url, method, {}, req);
};

const getGrammarTypeHelper = async (req: Request): Promise<any> => {
    const url = "/generate/grammar/types";
    const method = "GET";
    return sendRequest(url, method, {}, req);
};

const explanationHelper = async (explanationRequest: ExplanationRequest, req: Request): Promise<any> => {
    const url = "/explanation/v2";
    const method = "POST";
    return sendRequest(url, method, explanationRequest, req);
};

const generateGrammarExerciseHelper = async (
    grammarExerciseRequest: GrammarExerciseRequest,
    req: Request
): Promise<any> => {
    const url = "/generate/grammar/exercise";
    const method = "POST";
    return sendRequest(url, method, grammarExerciseRequest, req);
};

const generatePdfHelper = async (generatePdfRequest: GeneratePdfRequest, req: Request): Promise<any> => {
    const url = "/generate/pdf";
    const method = "POST";
    return sendRequest(url, method, generatePdfRequest, req);
};

// Combined operations
export const generateReading = async (req: Request, res: Response): Promise<void> => {
    try {
        const { prompt, model, word_count, hasFitB, hasSQ, hasTFNG, totalNumOfQ, level } =
            req.body as ReadingExerciseDtoRequest;
        // Create reading article request
        const readingArticleRequest: ReadingArticleRequest = {
            prompt: prompt,
            model: model,
            level: level,
            word_count: word_count,
        };

        const articleRes = await generateReadingArticleHelper(readingArticleRequest, req);
        const articleData = decryptJson(articleRes).payload;

        // Create reading exercise request
        const readingExerciseRequest: ReadingExerciseRequest = {
            title: articleData.title,
            article: articleData.content,
            hasFitB: hasFitB,
            hasSQ: hasSQ,
            hasTFNG: hasTFNG,
            level: level,
            totalNumOfQ: totalNumOfQ,
        };

        // Generate exercise based on article
        const exerciseRes = await generateReadingExerciseHelper(readingExerciseRequest, req);

        // Create combined response
        const response = {
            article: encryptJson(articleData.content),
            exercise: exerciseRes,
        };

        res.status(200).json(response);
    } catch (error) {
        logger.error(error);
        res.status(500).json({
            message: "Error generating reading exercise",
        });
    }
};

export const generateListening = async (req: Request, res: Response): Promise<void> => {
    try {
        const { prompt, model, word_count, gender, speed, level, intro, script } =
            req.body as ListeningExerciseDtoRequest;

        // Create listening script request
        const listeningScriptRequest: ListeningScriptRequest = {
            prompt: prompt,
            model: model,
            word_count: word_count,
            level: level,
        };

        const scriptRes = await generateListeningScriptHelper(listeningScriptRequest, req);
        const scriptData = decryptJson(scriptRes).payload;

        // Create listening exercise request
        const listeningExerciseRequest: ListeningExerciseRequest = {
            script: scriptData,
            level: level,
        };

        // Create listening audio request
        const listeningAudioRequest: ListeningAudioRequest = {
            script: scriptData,
            gender: gender,
            speed: speed,
            intro: intro || false,
            autogender: true,
        };

        // Generate exercise and audio in parallel
        const [exerciseRes, audioRes] = await Promise.all([
            generateListeningExerciseHelper(listeningExerciseRequest, req),
            generateListeningAudioHelper(listeningAudioRequest, req),
        ]);

        // Create combined response
        const response = {
            script: encryptJson(scriptData),
            exercise: exerciseRes,
            audio: audioRes,
        };

        res.status(200).json(response);
    } catch (error) {
        logger.error(error);
        res.status(500).json({
            message: "Error generating listening exercise",
        });
    }
};

export const generateDiyExercise = async (req: Request, res: Response): Promise<void> => {
    try {
        const diyRequest = req.body;
        const result = await generateDiyExerciseHelper(diyRequest, req);
        res.status(200).json(result);
    } catch (error) {
        res.status(500).json({
            message: "Error generating DIY exercise",
        });
    }
};

export const getGrammarTense = async (req: Request, res: Response): Promise<void> => {
    try {
        const result = await getGrammarTensesHelper(req);
        res.status(200).json(result);
    } catch (error) {
        res.status(500).json({
            message: "Error getting grammar tenses",
        });
    }
};

export const getGrammarType = async (req: Request, res: Response): Promise<void> => {
    try {
        const result = await getGrammarTypeHelper(req);
        res.status(200).json(result);
    } catch (error) {
        res.status(500).json({
            message: "Error getting grammar types",
        });
    }
};

export const generateListeningAudio = async (req: Request, res: Response): Promise<void> => {
    try {
        const listeningAudioRequest = req.body;
        const result = await generateListeningAudioHelper(listeningAudioRequest, req);
        res.status(200).json(result);
    } catch (error) {
        res.status(500).json({
            message: "Error generating listening audio",
        });
    }
};

export const generateGrammarExercise = async (req: Request, res: Response): Promise<void> => {
    try {
        const grammarExerciseRequest = req.body;
        const result = await generateGrammarExerciseHelper(grammarExerciseRequest, req);
        res.status(200).json(result);
    } catch (error) {
        res.status(500).json({
            message: "Error generating grammar exercise",
        });
    }
};

export const readingController = async (req: Request, res: Response): Promise<void> => {
    await generateReading(req, res);
};

export const generateReadingExercise = async (req: Request, res: Response): Promise<void> => {
    try {
        const readingExerciseRequest = req.body;
        const result = await generateReadingExerciseHelper(readingExerciseRequest, req);
        res.status(200).json(result);
    } catch (error) {
        res.status(500).json({
            message: "Error generating reading exercise",
        });
    }
};

export const listeningController = async (req: Request, res: Response): Promise<void> => {
    await generateListening(req, res);
};

export const generateListeningExercise = async (req: Request, res: Response): Promise<void> => {
    try {
        const listeningExerciseRequest = req.body;
        const result = await generateListeningExerciseHelper(listeningExerciseRequest, req);
        res.status(200).json(result);
    } catch (error) {
        res.status(500).json({
            message: "Error generating listening exercise",
        });
    }
};

export const generateListeningScript = async (req: Request, res: Response): Promise<void> => {
    try {
        const listeningScriptRequest = req.body;
        const result = await generateListeningScriptHelper(listeningScriptRequest, req);
        res.status(200).json(result);
    } catch (error) {
        res.status(500).json({
            message: "Error generating listening script",
        });
    }
};

export const generateReadingArticle = async (req: Request, res: Response): Promise<void> => {
    try {
        const readingArticleRequest = req.body;
        const result = await generateReadingArticleHelper(readingArticleRequest, req);
        res.status(200).json(result);
    } catch (error) {
        res.status(500).json({
            message: "Error generating reading article",
        });
    }
};

export const generatePdf = async (req: Request, res: Response): Promise<void> => {
    try {
        const generatePdfRequest = req.body;
        const userId = req.currentUser?.userId;
        if (!userId) {
            res.status(400).json({ message: "Invalid user" });
            return;
        }

        const connection = await MongoConnectionManager.getInstance().getConnection();
        const { User } = getModels(connection);
        const user = await User.findById(userId);
        //check if user has active premium subscription
        const isSubscriptedPremium =
            user?.subscriptions?.some(
                (sub) =>
                    [PaymentStatusEnum.ACTIVE, PaymentStatusEnum.TRIALING, PaymentStatusEnum.WTS_PAID].includes(
                        sub.status
                    ) && sub.productIds.includes(config.premiumPlanId)
            ) ?? false;

        const requestWithWatermark = {
            ...generatePdfRequest,
            watermark_text:
                isSubscriptedPremium || req.currentUser?.roles.includes("ADMIN")
                    ? ""
                    : process.env.WATERMARK_TEXT !== undefined
                      ? process.env.WATERMARK_TEXT
                      : "Generated by ACEssment",
        };

        const result = await generatePdfHelper(requestWithWatermark, req);
        res.status(200).json(result);
    } catch (error) {
        res.status(500).json({
            message: "Error generating PDF",
        });
    }
};

// Replace the existing generateCloneExercise implementation
export const generateCloneExercise = async (req: Request, res: Response): Promise<void> => {
    try {
        const files = (req.files as Express.Multer.File[]) || [];
        const prompt: string = req.body?.prompt;

        const imageB64s: string[] = [];
        for (const file of files) {
            const contentType = file.mimetype;

            const dataUri = imageToDataUri(file.buffer, contentType);
            imageB64s.push(dataUri);
        }

        const cloneRequest: CloneExerciseRequest = {
            image_b64s: imageB64s,
            prompt,
        };
        const result = await generateCloneExerciseHelper(cloneRequest, req);
        res.status(200).json(result);
    } catch (error) {
        logger.error(error);
        res.status(500).json({
            message: "Error generating cloned exercise",
        });
    }
};
export const generateMarking = async (req: Request, res: Response): Promise<void> => {
    try {
        const files = (req.files as Express.Multer.File[]) || [];
        let exerciseJson: any = (req.body as any)?.exercise_json;

        // TODO: Validate exerciseJson

        const imageB64s: string[] = [];

        for (const file of files) {
            const contentType = file.mimetype;
            const dataUri = imageToDataUri(file.buffer, contentType);
            imageB64s.push(dataUri);
        }

        const markingRequest: MarkingRequest = {
            image_b64s: imageB64s,
            exercise_json: exerciseJson,
        };

        const result = await generateMarkingHelper(markingRequest, req);
        res.status(200).json(result);
    } catch (error) {
        logger.error(error);
        res.status(500).json({
            message: "Error generating marking",
        });
    }
};

export const generateExplanation = async (req: Request, res: Response): Promise<void> => {
    try {
        const explanationRequest = req.body as ExplanationRequest;
        const result = await explanationHelper(explanationRequest, req);
        res.status(200).json(result);
    } catch (error) {
        logger.error(error);
        res.status(500).json({
            message: "Error generating explanation",
        });
    }
};

export const getUserGenerateTokens = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.currentUser?.userId;
        const userRoles = req.currentUser?.roles || [];
        const dateParam = req.query.date as string;

        // Default to today if no date provided
        const date = dateParam || new Date().toISOString().split("T")[0];

        if (!userId) {
            res.status(400).json({ message: "Invalid user" });
            return;
        }

        const connection = await MongoConnectionManager.getInstance().getConnection();
        const { GenerateRecord } = getModels(connection);

        // Get max tokens based on user role and subscription plan
        const maxTokens = await getUserMaxTokens(userId, userRoles);

        // Get used tokens for the specified date
        let usedTokens = 0;
        const startDate = new Date(date);
        startDate.setHours(0, 0, 0, 0);
        const endDate = new Date(date);
        endDate.setHours(23, 59, 59, 999);

        const records = await GenerateRecord.findOne({
            userId,
            createdAt: { $gte: startDate, $lte: endDate },
        });

        if (records) {
            usedTokens = records.count;
        }

        res.status(200).json({
            token: maxTokens - usedTokens,
            maxToken: maxTokens,
            lastUsedAt: records ? records.updatedAt : null,
        });
    } catch (error) {
        logger.error(`Error getting user generate tokens: ${error}`);
        res.status(500).json({
            message: "Error getting user generate tokens",
        });
    }
};
