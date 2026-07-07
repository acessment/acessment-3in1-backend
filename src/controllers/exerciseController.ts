import type { Request, Response } from "express";
import logger from "../config/logger.js";
import { Category } from "../enums/category.enum.js";
import type { InstEnum } from "../enums/inst.enum.js";
import type {
    CreateExerciseRequest,
    ExerciseFilter,
    ExerciseResponse,
    UpdateExerciseRequest,
} from "../types/exerciseType.js";
import type { Grade } from "../enums/grade.enum.js";
import { getModels } from "../models/modelFactory.js";
import { s3Service } from "../services/s3Service.js";
import MongoConnectionManager from "../config/MongoConnectionManager.js";
import config from "../config/config.js";
import type { IPagination } from "../types/common.js";

/**
 * Create a new exercise
 */
export const createExercise = async (req: Request, res: Response) => {
    const institutionId = req.currentUser?.institutionId as InstEnum;
    const connection = await MongoConnectionManager.getInstance().getConnection();
    const session = await connection.startSession();
    session.startTransaction();
    try {
        const request = req.body as CreateExerciseRequest;
        const { Exercise } = getModels(connection);

        // Create exercise
        const exercise = new Exercise({
            title: request.title,
            grade: request.grade,
            category: request.category,
            content: request.content,
            welcomeExercise: request.welcomeExercise,
        } as any);

        const savedExercise = await exercise.save({ session });

        // Handle audio upload for listening exercises
        if (request.category === Category.LISTENING && request.audioSrc) {
            let audioBase64 = request.audioSrc;
            // Remove data URI prefix if present
            if (audioBase64.includes(",")) {
                audioBase64 = audioBase64.split(",")[1];
            }
            await s3Service.uploadBase64(
                audioBase64,
                config.EXERCISE_AUDIO_BASE_PATH + savedExercise.id + ".mp3",
                institutionId
            );
        }

        // Handle thumbnail upload
        if (request.thumbnailSrc) {
            let thumbnailBase64 = request.thumbnailSrc;
            // Remove data URI prefix if present
            if (thumbnailBase64.includes(",")) {
                thumbnailBase64 = thumbnailBase64.split(",")[1];
            }
            await s3Service.uploadBase64(
                thumbnailBase64,
                config.EXERCISE_THUMBNAIL_BASE_PATH + savedExercise.id + ".png",
                institutionId
            );
        }

        await session.commitTransaction();
        res.status(201).json({
            message: "Exercise created successfully",
            id: savedExercise.id,
        });
    } catch (error: any) {
        await session.abortTransaction();
        logger.error(
            {
                error: error.stack || error.message,
                institutionId,
                exerciseTitle: req.body?.title,
            },
            `Error creating exercise: ${error.message}`
        );
        res.status(500).json({ message: "Server error" });
    } finally {
        session.endSession();
    }
};

/**
 * Get exercises with pagination and filtering
 */
export const getExercises = async (req: Request, res: Response<IPagination<any>>) => {
    try {
        const {
            categories,
            grades,
            createdStartedAt,
            createdEndedAt,
            keyword,
            welcomeExercise,
            page = 1,
            size = 10,
        } = req.query;
        const connection = await MongoConnectionManager.getInstance().getConnection();
        const { Exercise } = getModels(connection);

        // Parse query parameters
        const filter: ExerciseFilter = {};
        if (categories) filter.categories = (categories as string).split(",");
        if (grades) filter.grades = (grades as string).split(",");
        if (createdStartedAt) filter.createdStartedAt = new Date(createdStartedAt as string);
        if (createdEndedAt) filter.createdEndedAt = new Date(createdEndedAt as string);
        if (keyword) filter.keyword = keyword as string;
        if (welcomeExercise) filter.welcomeExercise = welcomeExercise === "true";

        // Build query
        const query: any = {};
        if (filter.categories?.length) query.category = { $in: filter.categories };
        if (filter.grades?.length) query.grade = { $in: filter.grades };
        if (filter.createdStartedAt) query.createdAt = { $gte: filter.createdStartedAt };
        if (filter.createdEndedAt) {
            query.createdAt = {
                ...query.createdAt,
                $lte: filter.createdEndedAt,
            };
        }
        if (filter.welcomeExercise) query.welcomeExercise = filter.welcomeExercise;
        if (filter.keyword) query.title = { $regex: filter.keyword, $options: "i" };

        const skip = Number(page) * Number(size);
        const totalCount = await Exercise.countDocuments(query);
        const exercises = await Exercise.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(size));

        // Format response
        const pageNumber = Number(page);
        const pageSize = Number(size);
        const totalPages = Math.ceil(totalCount / pageSize);
        const response: IPagination<any> = {
            content: exercises.map((exercise) => {
                const id = (exercise as any).id ?? (exercise as any)._id;
                const createdAt = (exercise as any).createdAt ?? (exercise as any).createdAt;
                return {
                    id,
                    title: exercise.title,
                    grade: exercise.grade,
                    category: exercise.category,
                    createdAt,
                };
            }),
            pageable: {
                pageNumber,
                pageSize,
                sort: { unsorted: true, sorted: false, empty: true },
                offset: pageNumber * pageSize,
                unpaged: false,
                paged: true,
            },
            totalPages,
            totalElements: totalCount,
            last: pageNumber + 1 >= totalPages,
            numberOfElements: exercises.length,
            first: pageNumber === 0,
            size: pageSize,
            number: pageNumber,
            sort: { unsorted: true, sorted: false, empty: true },
            empty: exercises.length === 0,
        };

        res.status(200).json(response);
    } catch (error: any) {
        const institutionId = req.currentUser?.institutionId;
        logger.error(
            {
                error: error.stack || error.message,
                institutionId,
                queryParams: req.query,
            },
            `Error getting exercises: ${error.message}`
        );
        res.sendStatus(500);
    }
};

/**
 * Get exercise by ID with full details including audio
 */
export const getExerciseById = async (req: Request, res: Response) => {
    try {
        const institutionId = req.currentUser?.institutionId as InstEnum;
        const connection = await MongoConnectionManager.getInstance().getConnection();
        const { Exercise } = getModels(connection);
        const id = req.params.id;
        const exercise = await Exercise.findById(id);
        if (!exercise) {
            return res.status(404).json({ message: "Exercise not found" });
        }

        const response: ExerciseResponse = {
            id: String(exercise._id),
            title: exercise.title,
            grade: exercise.grade,
            category: exercise.category,
            content: exercise.content,
            welcomeExercise: exercise.welcomeExercise || false,
            updatedAt: exercise.updatedAt,
            assignDate: exercise.assignDate || undefined,
            uploadPDFLibrary: exercise.uploadPDFLibrary || false,
        };

        if (exercise.category === Category.LISTENING) {
            const audioBuffer = await s3Service.getFile(
                config.EXERCISE_AUDIO_BASE_PATH + exercise._id + ".mp3",
                institutionId
            );
            if (audioBuffer) {
                response.audioSrc = "data:audio/mp3;base64," + audioBuffer.toString("base64");
            }
        }

        res.status(200).json(response);
    } catch (error: any) {
        const institutionId = req.currentUser?.institutionId;
        logger.error(
            {
                error: error.stack || error.message,
                institutionId,
                exerciseId: req.params.id,
            },
            `Error getting exercise by ID: ${error.message}`
        );
        res.status(500).json({ message: "Server error" });
    }
};

/**
 * Update an existing exercise
 */
export const updateExercise = async (req: Request, res: Response) => {
    const institutionId = req.currentUser?.institutionId as InstEnum;
    const connection = await MongoConnectionManager.getInstance().getConnection();
    const session = await connection.startSession();
    session.startTransaction();
    try {
        const request = req.body as UpdateExerciseRequest;
        const { Exercise } = getModels(connection);

        const exercise = await Exercise.findOne({
            _id: req.params.id,
        }).session(session);

        if (!exercise) {
            await session.abortTransaction();
            return res.status(404).json({ message: "Exercise not found" });
        }

        exercise.title = request.title;
        exercise.grade = request.grade as Grade[];
        exercise.category = request.category as Category;
        exercise.content = request.content;
        exercise.welcomeExercise = request.welcomeExercise;

        await exercise.save({ session });

        if (request.thumbnailSrc) {
            let thumbnailBase64 = request.thumbnailSrc;
            if (thumbnailBase64.includes(",")) {
                thumbnailBase64 = thumbnailBase64.split(",")[1];
            }
            await s3Service.uploadBase64(
                thumbnailBase64,
                config.EXERCISE_THUMBNAIL_BASE_PATH + exercise._id + ".png",
                institutionId
            );
        }

        if (request.category === Category.LISTENING && request.audioSrc) {
            let audioBase64 = request.audioSrc;
            if (audioBase64.includes(",")) {
                audioBase64 = audioBase64.split(",")[1];
            }
            await s3Service.uploadBase64(
                audioBase64,
                config.EXERCISE_AUDIO_BASE_PATH + exercise._id + ".mp3",
                institutionId
            );
        }

        await session.commitTransaction();
        res.status(200).json({ message: "Exercise updated successfully" });
    } catch (error: any) {
        await session.abortTransaction();
        logger.error(
            {
                error: error.stack || error.message,
                institutionId,
                exerciseId: req.params.id,
                exerciseTitle: req.body?.title,
            },
            `Error updating exercise: ${error.message}`
        );
        res.status(500).json({ message: "Server error" });
    } finally {
        session.endSession();
    }
};

/**
 * Delete an exercise
 */
export const deleteExercise = async (req: Request, res: Response) => {
    const institutionId = req.currentUser?.institutionId as InstEnum;
    const connection = await MongoConnectionManager.getInstance().getConnection();
    const session = await connection.startSession();
    session.startTransaction();
    try {
        const { Exercise, Homework } = getModels(connection);
        const exerciseId = req.params.id;

        const exercise = await Exercise.findOne({ _id: exerciseId }).session(session);
        if (!exercise) {
            await session.abortTransaction();
            logger.error(`Attempt to delete non-existent exercise ${exerciseId}`);
            return res.status(404).json({ message: "Exercise not found" });
        }

        const homeworkCount = await Homework.countDocuments({ exerciseId: exerciseId }).session(session);
        if (homeworkCount > 0) {
            await session.abortTransaction();
            logger.error(`Attempt to delete exercise ${exerciseId} which is used in homework`);
            return res.status(400).json({
                message: "This exercise is used in assigned homework, please delete the homework first",
            });
        }

        await Exercise.deleteOne({ _id: exerciseId }).session(session);

        await s3Service.deleteFile(config.EXERCISE_THUMBNAIL_BASE_PATH + exerciseId + ".png", institutionId);

        if (exercise.category === Category.LISTENING) {
            await s3Service.deleteFile(config.EXERCISE_AUDIO_BASE_PATH + exerciseId + ".mp3", institutionId);
        }

        await session.commitTransaction();
        res.status(200).json({ message: "Exercise deleted successfully" });
    } catch (error: any) {
        await session.abortTransaction();
        logger.error(
            {
                error: error.stack || error.message,
                institutionId,
                exerciseId: req.params.id,
            },
            `Error deleting exercise: ${error.message}`
        );
        res.status(500).json({ message: "Server error" });
    } finally {
        session.endSession();
    }
};

// delete list of exercises
export const deleteExercises = async (req: Request, res: Response) => {
    const institutionId = req.currentUser?.institutionId as InstEnum;
    const connection = await MongoConnectionManager.getInstance().getConnection();
    const session = await connection.startSession();
    session.startTransaction();
    try {
        const { Exercise, Homework } = getModels(connection);
        const exerciseIds: string[] = req.body.exerciseIds;
        for (const exerciseId of exerciseIds) {
            const exercise = await Exercise.findOne({ _id: exerciseId }).session(session);
            if (!exercise) {
                logger.error(`Attempt to delete non-existent exercise ${exerciseId}`);
                await session.abortTransaction();
                return res.status(404).json({ message: `Exercise not found: ${exerciseId}` });
            }
            const homeworkCount = await Homework.countDocuments({ exerciseId: exerciseId }).session(session);
            if (homeworkCount > 0) {
                await session.abortTransaction();
                logger.error(`Attempt to delete exercise ${exerciseId} which is used in homework`);
                return res.status(400).json({
                    message: `This exercise is used in assigned homework, please delete the homework first: ${exerciseId}`,
                });
            }
            await Exercise.deleteOne({ _id: exerciseId }).session(session);
            await s3Service.deleteFile(config.EXERCISE_THUMBNAIL_BASE_PATH + exerciseId + ".png", institutionId);
            if (exercise.category === Category.LISTENING) {
                await s3Service.deleteFile(config.EXERCISE_AUDIO_BASE_PATH + exerciseId + ".mp3", institutionId);
            }
        }

        await session.commitTransaction();
        res.status(200).json({ message: "Exercises deleted successfully" });
    } catch (error: any) {
        await session.abortTransaction();
        logger.error(
            {
                error: error.stack || error.message,
                institutionId,
                exerciseIds: req.body?.exerciseIds,
            },
            `Error deleting exercises: ${error.message}`
        );
        res.status(500).json({ message: "Server error" });
    } finally {
        session.endSession();
    }
};
