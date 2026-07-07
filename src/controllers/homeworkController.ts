import type { Request, Response } from "express";
import MongoConnectionManager from "../config/MongoConnectionManager.js";
import logger from "../config/logger.js";
import { getFileUrl } from "../services/index.js";
import { HomeworkSubmissionStatus } from "../enums/homeworkSubmissionStatus.enum.js";
import { Category } from "../enums/category.enum.js";
import { getModels } from "../models/modelFactory.js";
import type {
    HomeworkSummaryFilter,
    MarkingDetailResponse,
    CreateHomeworkRequest,
    MarkingRequest,
    HomeworkDetailResponse,
} from "../types/homeworkTypes.js";
import * as HomeworkSummaryViewRepository from "../repository/index.js";
import type { InstEnum } from "../enums/inst.enum.js";
import config from "../config/config.js";
import type { PaginationOptions } from "../types/common.js";
import { PaymentStatusEnum } from "../enums/paymentStatus.enum.js";
import { buildHomeworkMatchFilter } from "../utils/homeworkFilters.js";

// Helper function to determine homework submission status
const getHomeworkSubmissionStatus = (homework: any): HomeworkSubmissionStatus => {
    if (homework.submittedDate) {
        return HomeworkSubmissionStatus.Submitted;
    } else if (new Date(homework.expiryDate) < new Date()) {
        return HomeworkSubmissionStatus.Expired;
    } else {
        return HomeworkSubmissionStatus.Pending;
    }
};

// Helper function to determine marking status
const getMarkingStatus = (homework: any): string => {
    if (homework.submittedDate) {
        if (homework.markedAt) {
            return "Marked";
        } else {
            return "Pending";
        }
    } else {
        return "Not Submitted";
    }
};

/**
 * Create multiple homework assignments in batch
 */
export const createHomeworkList = async (req: Request, res: Response) => {
    const connection = await MongoConnectionManager.getInstance().getConnection();
    const session = await connection.startSession();
    session.startTransaction();

    try {
        const createRequests: CreateHomeworkRequest[] = req.body;
        const { Homework } = getModels(connection);

        const homeworkList = createRequests.map((request) => ({
            title: request.title,
            assignedStudentId: request.assignedStudentId,
            assignedTeacherId: request.assignedTeacherId,
            startDate: request.startDate || new Date(),
            expiryDate: request.expiryDate,
            exerciseId: request.exerciseId,
            username: request.username,
            category: request.category,
            grade: request.grade,
        }));

        // Insert homework documents
        const insertedHomeworks = await Homework.insertMany(homeworkList as any[], { session });

        // Use the AuditPlugin's auditInsertMany method for proper audit trails
        if (req.currentUser) {
            await (Homework as any).auditInsertMany(insertedHomeworks, {
                userId: String(req.currentUser.userId),
                institutionId: String(req.currentUser.institutionId),
            });
        }

        await session.commitTransaction();

        res.status(201).json({ message: "Homework list created successfully" });
    } catch (error: any) {
        await session.abortTransaction();
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    } finally {
        session.endSession();
    }
};

/**
 * Delete homework
 */
export const deleteHomework = async (req: Request, res: Response) => {
    const ids = req.body as string[];
    const connection = await MongoConnectionManager.getInstance().getConnection();
    const session = await connection.startSession();
    session.startTransaction();
    try {
        const { Homework } = getModels(connection);

        const existingHomeworks = await Homework.find({
            _id: { $in: ids },
        }).session(session);

        if (existingHomeworks.length !== ids.length) {
            await session.abortTransaction();
            return res.status(404).json({ message: "One or more homework not found" });
        }
        await Homework.deleteMany({ _id: { $in: ids } }, { session } as any).set("_currentUser", req.currentUser);
        await session.commitTransaction();

        res.status(200).json({ message: "Homework deleted" });
    } catch (error: any) {
        await session.abortTransaction();
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    } finally {
        session.endSession();
    }
};

/**
 * Submit marking for a homework
 */
export const submitMarking = async (req: Request, res: Response) => {
    const connection = await MongoConnectionManager.getInstance().getConnection();
    const session = await connection.startSession();
    session.startTransaction();

    try {
        const { Homework } = getModels(connection);
        const homeworkId = req.params.id;
        const request = req.body as MarkingRequest;
        const userId = req.currentUser?.userId;

        const homework = await Homework.findById(homeworkId).session(session);
        if (!homework) {
            await session.abortTransaction();
            return res.status(404).json({ message: "Homework not found" });
        }

        await Homework.findByIdAndUpdate(
            homeworkId,
            {
                markedBy: userId,
                markingJson: request.markingJson,
                markedAt: new Date(),
                score: request.score,
                maxScore: request.maxScore,
            },
            { session, new: true }
        ).set("_currentUser", req.currentUser); // Attach current user here

        await session.commitTransaction();
        res.status(200).json({ message: "Homework marked successfully" });
    } catch (error: any) {
        await session.abortTransaction();
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    } finally {
        session.endSession();
    }
};

/**
 * Get marking details for a homework
 */
export const getMarkingDetailById = async (req: Request, res: Response) => {
    try {
        const connection = await MongoConnectionManager.getInstance().getConnection();
        const { Homework, User } = getModels(connection);
        const homeworkId = req.params.id;

        const homework = await Homework.findById(homeworkId);
        if (!homework) {
            logger.error(`Homework not found: ${homeworkId}`);
            return res.status(404).json({ message: "Homework not found" });
        }

        if (!homework.submittedDate) {
            logger.error(`Homework not submitted yet: ${homeworkId}`);
            return res.status(400).json({ message: "This homework has not been submitted yet" });
        }

        const student = await User.findById(homework.assignedStudentId)
            .populate({ path: "classGroupId", select: "name" })
            .populate({ path: "schoolId", select: "name" });
        if (!student) {
            return res.status(404).json({ message: "Student not found" });
        }

        const response: MarkingDetailResponse = {
            id: String(homework._id),
            title: homework.title,
            grade: homework.grade,
            username: student.username,
            score: homework.score || 0,
            maxScore: homework.maxScore || 0,
            markingJson: homework.markingJson,
            markedAt: homework.markedAt,
            submittedDate: homework.submittedDate,
            classGroups: student.classGroupId || [],
            school: student.schoolId || null,
        } as any;

        res.status(200).json(response);
    } catch (error: any) {
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

/**
 * Get user homework summaries with filters and pagination (similar to Java getUserHomeworkSummaries)
 */
export const getCurrentUserHomeworkSummaries = async (req: Request, res: Response) => {
    try {
        const userId = (req as any)?.params?.userId ?? req.currentUser?.userId;
        const categories = (req.query.categories as string) || "";
        const submissionStatus = (req.query.submissionStatus as string) || undefined;
        const startDate = (req.query.startDate as string) || "";
        const expiryDate = (req.query.expiryDate as string) || "";
        const keyword = (req.query.keyword as string) || "";
        const excludeFutureHomework = req.query.excludeFutureHomework === "true";
        const page = req.query.page ? Number(req.query.page) + 1 : 1;
        const limit = req.query.limit ? Number(req.query.limit) : 10;

        const categoryList = categories !== "" ? categories.split(",") : [];
        const filter: HomeworkSummaryFilter = {
            categories: categoryList.length > 0 ? categoryList : undefined,
            userId,
            submissionStatus,
            startDate: startDate !== "" ? new Date(startDate) : undefined,
            expiryDate: expiryDate !== "" ? new Date(expiryDate) : undefined,
            keyword: keyword !== "" ? keyword : undefined,
            excludeFutureHomework,
        };
        const pagination: PaginationOptions = { page, limit };

        const connection = await MongoConnectionManager.getInstance().getConnection();
        const result = await HomeworkSummaryViewRepository.findHomeworkSummariesByFilters(
            connection,
            filter,
            pagination
        );

        res.status(200).json(result);
    } catch (error: any) {
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

/**
 * Get a user's homework list with optional startDate and expiryDate filters, mapping to DTOs with S3 thumbnail URLs
 */
export const getUserHomeworkList = async (req: Request, res: Response) => {
    const startTime = Date.now();
    try {
        const institutionId = req.currentUser?.institutionId as InstEnum;
        const connection = await MongoConnectionManager.getInstance().getConnection();
        const { Homework, User } = getModels(connection);

        const userId = req.currentUser?.userId;
        if (!userId) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        const { startDate = "", expiryDate = "" } = req.query as any;
        const page = req.query.page ? Number(req.query.page) : 1;
        const limit = req.query.limit ? Number(req.query.limit) : 10;

        logger.debug(
            `getUserHomeworkList called by user ${userId}, startDate: ${startDate}, expiryDate: ${expiryDate}, page: ${page}, limit: ${limit}`
        );

        // Check if user has 3-in-1 subscription (skip in Catherine environment)
        let isSubscripted3In1: boolean | undefined = undefined;

        if (!config.isCatherineEnv) {
            const queryStart = Date.now();
            const subscription = await User.findById(userId).select("subscriptions").lean();
            const queryDuration = Date.now() - queryStart;

            if (queryDuration > 1000) {
                logger.warn(`Slow subscription query: ${queryDuration}ms for user ${userId}`);
            }

            isSubscripted3In1 =
                subscription?.subscriptions?.some(
                    (sub) =>
                        sub.productIds.includes(config.threeInOnePlanId) &&
                        (sub.status === PaymentStatusEnum.ACTIVE ||
                            sub.status === PaymentStatusEnum.TRIALING ||
                            sub.status === PaymentStatusEnum.WTS_PAID)
                ) ?? false;
        }

        const filter = buildHomeworkMatchFilter({
            userId: String(userId),
            startDate,
            expiryDate,
            isSubscripted3In1,
        });

        // Count total documents for pagination
        const countStart = Date.now();
        const total = await Homework.countDocuments(filter);
        const countDuration = Date.now() - countStart;

        if (countDuration > 1000) {
            logger.warn(`Slow count query: ${countDuration}ms for user ${userId}`);
        }

        // Fetch homework with pagination
        const homeworkQueryStart = Date.now();
        const skip = (page - 1) * limit;
        const homeworks = await Homework.find(filter).skip(skip).limit(limit).lean().exec();

        const homeworkQueryDuration = Date.now() - homeworkQueryStart;
        if (homeworkQueryDuration > 1000) {
            logger.warn(
                `Slow homework query: ${homeworkQueryDuration}ms for user ${userId}, returned ${homeworks.length} items`
            );
        }

        // Load thumbnails in parallel for better performance
        const thumbnailStart = Date.now();
        const userHomeworkDtoList = await Promise.all(
            homeworks.map(async (homework) => {
                const thumbnailSrc = await getFileUrl(
                    config.EXERCISE_THUMBNAIL_BASE_PATH + homework.exerciseId + ".png",
                    institutionId
                );
                return {
                    id: homework._id,
                    title: homework.title,
                    startDate: homework.startDate,
                    expiryDate: homework.expiryDate,
                    category: homework.category,
                    submissionStatus: homework.isDemoHomework
                        ? HomeworkSubmissionStatus.Pending
                        : getHomeworkSubmissionStatus(homework),
                    thumbnailSrc,
                };
            })
        );
        const thumbnailDuration = Date.now() - thumbnailStart;

        const totalPages = Math.ceil(total / limit);
        const totalDuration = Date.now() - startTime;
        logger.debug(
            `getUserHomeworkList completed in ${totalDuration}ms (count: ${countDuration}ms, query: ${homeworkQueryDuration}ms, thumbnails: ${thumbnailDuration}ms) for user ${userId}, page ${page}/${totalPages}, returned ${userHomeworkDtoList.length} of ${total} items`
        );

        res.status(200).json({
            data: userHomeworkDtoList,
            total,
            page, // Return same page number as received
            limit,
            totalPages,
        });
    } catch (error: any) {
        const duration = Date.now() - startTime;
        logger.error(`getUserHomeworkList error after ${duration}ms: ${error}`);
        res.status(500).json({ message: "Server error" });
    }
};

/**
 * Get homework detail by ID
 */
export const getHomeworkDetailById = async (req: Request, res: Response) => {
    try {
        const institutionId = req.currentUser?.institutionId as InstEnum;
        const connection = await MongoConnectionManager.getInstance().getConnection();
        const { Homework, Exercise } = getModels(connection);
        const { id } = req.params;
        const homework = await Homework.findById(id);
        if (!homework) {
            return res.status(404).json({ message: "Homework not found" });
        }
        console.log(config.isCatherineEnv);

        let contentJson: any;
        const isSubmitted = !!homework.submittedDate;

        if (!isSubmitted) {
            const exercise = await Exercise.findById((homework.toJSON() as any).exerciseId);
            if (!exercise) {
                return res.status(404).json({ message: "Exercise not found" });
            }
            contentJson = exercise.content;
        } else {
            contentJson = homework.markedBy ? homework.markingJson : homework.submittedJson;
        }

        const now = new Date();

        let submissionStatus: HomeworkSubmissionStatus;
        if (!isSubmitted && homework.expiryDate < now) {
            submissionStatus = HomeworkSubmissionStatus.Expired;
        } else if (!isSubmitted) {
            submissionStatus = HomeworkSubmissionStatus.Pending;
        } else {
            submissionStatus = HomeworkSubmissionStatus.Submitted;
        }

        let audioSrc: string | null = null;
        if (homework.category === Category.LISTENING) {
            audioSrc = await getFileUrl(config.EXERCISE_AUDIO_BASE_PATH + homework.exerciseId + ".mp3", institutionId);
        }

        const response: HomeworkDetailResponse = {
            id: String(homework._id),
            title: homework.title,
            category: homework.category,
            audioSrc,
            markingStatus: getMarkingStatus(homework),
            markedAt: homework.markedAt,
            grade: homework.grade,
            startDate: homework.startDate,
            expiryDate: homework.expiryDate,
            username: homework.username,
            score: homework.score,
            maxScore: homework.maxScore,
            contentJson,
            ...(config.isCatherineEnv ? {} : { isDemoHomework: homework.isDemoHomework || false }),
            submittedDate: homework.submittedDate,
            submissionStatus,
        } as any;

        res.status(200).json(response);
    } catch (error: any) {
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

/**
 * Submit homework atomically (only if not already submitted)
 * Matches Java/Spring atomic update pattern
 */
export const submitHomework = async (req: Request, res: Response) => {
    const connection = await MongoConnectionManager.getInstance().getConnection();
    const session = await connection.startSession();

    session.startTransaction();
    try {
        const { Homework } = getModels(connection);
        const userId = req.currentUser?.userId;
        const { homeworkId, submittedJson, score, maxScore, markingJson } = req.body as any;

        const updatedHomework = await Homework.findOneAndUpdate(
            {
                _id: homeworkId,
                $or: [{ submittedDate: { $exists: false } }, { submittedDate: null }],
            },
            {
                $set: {
                    submittedJson,
                    score,
                    maxScore,
                    markingJson,
                    submittedDate: new Date(),
                },
            },
            { new: true, session }
        ).set("_currentUser", req.currentUser); // Attach current user here

        if (!updatedHomework) {
            await session.abortTransaction();
            logger.error(`Homework submission failed or already submitted: ${homeworkId}`);
            return res.status(400).json({ message: "Homework already submitted or not found" });
        }

        await session.commitTransaction();

        return res.status(200).json({ message: "Homework submitted successfully" });
    } catch (error: any) {
        await session.abortTransaction();
        logger.error(error);
        return res.status(500).json({ message: "Server error" });
    } finally {
        session.endSession();
    }
};

/**
 * Get all homework summaries with filters and pagination
 */
export const getAllHomeworkSummaries = async (req: Request, res: Response) => {
    try {
        const {
            classGroups,
            keyword,
            schools,
            grades,
            categories,
            submissionStatus,
            markingStatus,
            startDate,
            expiryDate,
            excludeFutureHomework,
            page = 1,
            size = 10,
        } = req.query as any;

        const filter: HomeworkSummaryFilter = {
            classGroupIds: classGroups ? (classGroups as string).split(",") : undefined,
            keyword: keyword as string,
            schoolIds: schools ? (schools as string).split(",") : undefined,
            grades: grades ? (grades as string).split(",") : undefined,
            categories: categories ? (categories as string).split(",") : undefined,
            submissionStatus: submissionStatus as string,
            markingStatus: markingStatus as string,
            startDate: startDate ? new Date(startDate as string) : undefined,
            expiryDate: expiryDate ? new Date(expiryDate as string) : undefined,
            excludeFutureHomework: excludeFutureHomework === "true",
        };
        const pagination: PaginationOptions = { page: Number(page) + 1, limit: Number(size) };

        const connection = await MongoConnectionManager.getInstance().getConnection();
        const result = await HomeworkSummaryViewRepository.findHomeworkSummariesByFilters(
            connection,
            filter,
            pagination
        );
        res.status(200).json(result);
    } catch (error: any) {
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    }
};
