/**
 * HomeworkSummaryViewRepository.ts
 *
 * This file contains the aggregation pipeline for the HomeworkSummaryView.
 * It provides homework summaries with user, school, and class group information,
 * along with submission and marking status calculations.
 */

import logger from "../config/logger.js";
import type { IPagination, PaginationOptions } from "../types/common.js";
import type { HomeworkSummaryFilter } from "../types/homeworkTypes.js";
import mongoose from "mongoose";
import { getModels } from "../models/modelFactory.js";
import { buildHomeworkMatchFilter } from "../utils/homeworkFilters.js";
import config from "../config/config.js";
import { PaymentStatusEnum } from "../enums/paymentStatus.enum.js";

// Define the pipeline stages type
type PipelineStage = Record<string, any>;

/**
 * Returns the aggregation pipeline stages for the HomeworkSummaryView
 */
export const getHomeworkSummaryPipeline = (): PipelineStage[] => {
    return [
        {
            $lookup: {
                from: "User",
                localField: "assignedStudentId",
                foreignField: "_id", // <-- fix here
                as: "homeworkUser",
            },
        },
        {
            $unwind: {
                path: "$homeworkUser",
                preserveNullAndEmptyArrays: true,
            },
        },
        {
            $lookup: {
                from: "ClassGroup",
                localField: "homeworkUser.classGroupId",
                foreignField: "_id",
                as: "userClassGroup",
            },
        },
        {
            $lookup: {
                from: "School",
                localField: "homeworkUser.schoolId",
                foreignField: "_id",
                as: "userSchool",
            },
        },
        {
            $unwind: {
                path: "$userSchool",
                preserveNullAndEmptyArrays: true,
            },
        },
        {
            $project: {
                id: "$_id",
                title: "$title",
                category: "$category",
                grade: "$grade",
                startDate: "$startDate",
                expiryDate: "$expiryDate",
                submittedDate: "$submittedDate",
                username: "$homeworkUser.username",
                assignedStudentId: "$assignedStudentId",
                school: {
                    $cond: {
                        if: {
                            $or: [
                                {
                                    $eq: [{ $ifNull: ["$userSchool", null] }, null],
                                },
                                { $eq: [{ $type: "$userSchool" }, "missing"] },
                            ],
                        },
                        then: null,
                        else: {
                            schoolId: { $toString: "$userSchool._id" },
                            name: "$userSchool.name",
                        },
                    },
                },
                classGroups: {
                    $map: {
                        input: { $ifNull: ["$userClassGroup", []] },
                        as: "group",
                        in: {
                            classGroupId: { $toString: "$$group._id" },
                            name: "$$group.name",
                        },
                    },
                },
                percentageScore: {
                    $cond: {
                        if: { $gt: ["$maxScore", 0] },
                        then: {
                            $multiply: [
                                {
                                    $divide: ["$score", "$maxScore"],
                                },
                                100,
                            ],
                        },
                        else: 0,
                    },
                },
                submissionStatus: {
                    $cond: [
                        { $eq: [{ $type: "$submittedDate" }, "date"] },
                        "Submitted",
                        {
                            $cond: [
                                {
                                    $lt: [new Date(), "$expiryDate"],
                                },
                                "Pending",
                                "Expired",
                            ],
                        },
                    ],
                },
                markingStatus: {
                    $cond: {
                        if: { $eq: [{ $type: "$submittedDate" }, "date"] },
                        then: {
                            $cond: {
                                if: {
                                    $eq: [
                                        {
                                            $type: "$markedAt",
                                        },
                                        "date",
                                    ],
                                },
                                then: "Marked",
                                else: "Pending",
                            },
                        },
                        else: null,
                    },
                },
            },
        },
    ];
};

/**
 * Create a MongoDB view for Homework Summary
 * Used in migrations or initial setup
 */
export const createHomeworkSummaryView = {
    viewOn: "Homework",
    pipeline: getHomeworkSummaryPipeline(),
};

/**
 * DTO for summary result
 */
export interface HomeworkSummaryDTO {
    id: string;
    title: string;
    category: string;
    grade: string[];
    startDate: Date;
    expiryDate: Date;
    submittedDate?: Date;
    username: string; // Populated from homeworkUser.username in aggregation, camelCase for API
    assignedStudentId: string;
    school: any;
    classGroups: any[];
    percentageScore: number;
    submissionStatus: string;
    markingStatus: string | null;
}

/**
 * Find homework summaries by various filters with pagination (optimized)
 * @param connection - Per-institution mongoose connection
 * @param filter - Filter parameters
 * @param options - Pagination options
 * @returns Promise resolving to paginated homework summaries in IPagination format
 */
export const findHomeworkSummariesByFilters = async (
    connection: mongoose.Connection,
    filter: HomeworkSummaryFilter,
    options: PaginationOptions
): Promise<IPagination<HomeworkSummaryDTO>> => {
    const startTime = Date.now();
    try {
        const { Homework, User } = getModels(connection);

        // Optimization: Only check subscription if userId is provided and not in Catherine environment
        let isSubscripted3In1: boolean | undefined = undefined;
        if (filter.userId && !config.isCatherineEnv) {
            const subscriptionQueryStart = Date.now();
            // Optimization: Use select and lean for faster query
            const subscription = await User.findById(filter.userId).select("subscriptions").lean().exec();

            const subscriptionQueryDuration = Date.now() - subscriptionQueryStart;
            if (subscriptionQueryDuration > 500) {
                logger.warn(
                    `Slow subscription query in findHomeworkSummariesByFilters: ${subscriptionQueryDuration}ms for user ${filter.userId}`
                );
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

        // Step 1: Build initial match filter using utility function
        const initialMatch = buildHomeworkMatchFilter({
            categories: filter.categories,
            grades: filter.grades,
            userId: filter.userId,
            keyword: filter.keyword,
            startDate: filter.startDate,
            expiryDate: filter.expiryDate,
            isSubscripted3In1: isSubscripted3In1,
        });

        // Filter out homework that hasn't started yet (only for student views)
        if (filter.excludeFutureHomework) {
            initialMatch.startDate = { $lte: new Date() };
        }

        logger.debug(
            `HomeworkSummary query - filters: ${JSON.stringify({
                userId: filter.userId,
                categories: filter.categories?.length,
                grades: filter.grades?.length,
                schoolIds: filter.schoolIds?.length,
                classGroupIds: filter.classGroupIds?.length,
                keyword: filter.keyword,
                page: options.page,
                limit: options.limit,
            })}`
        );

        // Build pipeline with early filtering
        const pipeline: any[] = [{ $match: initialMatch }];

        // Step 2: School filtering (if needed)
        if (filter.schoolIds && filter.schoolIds.length > 0) {
            pipeline.push(
                {
                    $lookup: {
                        from: "User",
                        localField: "assignedStudentId",
                        foreignField: "_id",
                        as: "homeworkUser",
                    },
                },
                { $unwind: { path: "$homeworkUser", preserveNullAndEmptyArrays: true } },
                {
                    $match: {
                        "homeworkUser.schoolId": { $in: filter.schoolIds.map((id) => new mongoose.Types.ObjectId(id)) },
                    },
                }
            );
        }

        // Step 3: Class group filtering (if needed)
        if (filter.classGroupIds && filter.classGroupIds.length > 0) {
            if (!filter.schoolIds || filter.schoolIds.length === 0) {
                // If not already looked up User
                pipeline.push(
                    {
                        $lookup: {
                            from: "User",
                            localField: "assignedStudentId",
                            foreignField: "_id",
                            as: "homeworkUser",
                        },
                    },
                    { $unwind: { path: "$homeworkUser", preserveNullAndEmptyArrays: true } }
                );
            }
            pipeline.push(
                {
                    $lookup: {
                        from: "ClassGroup",
                        localField: "homeworkUser.classGroupId",
                        foreignField: "_id",
                        as: "userClassGroup",
                    },
                },
                {
                    $match: {
                        "userClassGroup._id": {
                            $in: filter.classGroupIds.map((id) => new mongoose.Types.ObjectId(id)),
                        },
                    },
                }
            );
        }

        // Step 4: Pre-compute and filter submission/marking status before pagination
        // Optimization: Calculate current date once instead of in pipeline
        const currentDate = new Date();
        pipeline.push({
            $addFields: {
                computedSubmissionStatus: {
                    $cond: [
                        { $eq: [{ $type: "$submittedDate" }, "date"] },
                        "Submitted",
                        {
                            $cond: [{ $lt: [currentDate, "$expiryDate"] }, "Pending", "Expired"],
                        },
                    ],
                },
                computedMarkingStatus: {
                    $cond: {
                        if: { $eq: [{ $type: "$submittedDate" }, "date"] },
                        then: {
                            $cond: {
                                if: { $eq: [{ $type: "$markedAt" }, "date"] },
                                then: "Marked",
                                else: "Pending",
                            },
                        },
                        else: null,
                    },
                },
            },
        });

        // Apply status filters before pagination
        if (filter.submissionStatus) {
            pipeline.push({ $match: { computedSubmissionStatus: filter.submissionStatus } });
        }
        if (filter.markingStatus) {
            pipeline.push({ $match: { computedMarkingStatus: filter.markingStatus } });
        }

        // Add sorting and pagination
        pipeline.push({ $sort: { _id: -1 } });
        const skip = (options.page - 1) * options.limit;

        // Facet for pagination with accurate counts
        pipeline.push({
            $facet: {
                data: [{ $skip: skip }, { $limit: options.limit }, ...getHomeworkSummaryPipeline()],
                totalCount: [{ $count: "total" }],
            },
        });

        // Run the single aggregation with timeout
        const aggregationStart = Date.now();
        
        const aggResult = await Homework.aggregate(pipeline, {
            allowDiskUse: true,
            maxTimeMS: 25000, // 25 second timeout for aggregation
        });

        const aggregationDuration = Date.now() - aggregationStart;

        const data = aggResult[0]?.data || [];
        const total = aggResult[0]?.totalCount[0]?.total || 0;
        const totalPages = Math.ceil(total / options.limit);
        const currentPageIndex = options.page - 1;
        const isFirst = options.page === 1;
        const isLast = options.page >= totalPages;
        const numberOfElements = data.length;
        const isEmpty = numberOfElements === 0;
        const offset = currentPageIndex * options.limit;

        const totalDuration = Date.now() - startTime;

        if (totalDuration > 2000) {
            logger.warn(
                `Slow HomeworkSummary query: ${totalDuration}ms (aggregation: ${aggregationDuration}ms), returned ${numberOfElements}/${total} items`
            );
        } else {
            logger.debug(
                `HomeworkSummary query completed in ${totalDuration}ms (aggregation: ${aggregationDuration}ms), returned ${numberOfElements}/${total} items`
            );
        }

        return {
            content: data as HomeworkSummaryDTO[],
            pageable: {
                pageNumber: currentPageIndex,
                pageSize: options.limit,
                sort: { unsorted: true, sorted: false, empty: true },
                offset: offset,
                unpaged: false,
                paged: true,
            },
            totalPages: totalPages,
            totalElements: total,
            last: isLast,
            numberOfElements: numberOfElements,
            first: isFirst,
            size: options.limit,
            number: currentPageIndex,
            sort: { unsorted: true, sorted: false, empty: true },
            empty: isEmpty,
        };
    } catch (error: any) {
        const duration = Date.now() - startTime;
        logger.error(`HomeworkSummary query error after ${duration}ms: ${error}`);

        // Check for timeout error
        if (error.code === 50 || error.message?.includes("timeout")) {
            logger.error("HomeworkSummary aggregation timed out - query is too complex or indexes are missing");
        }

        throw error;
    }
};

export type { PaginationOptions, IPagination };
