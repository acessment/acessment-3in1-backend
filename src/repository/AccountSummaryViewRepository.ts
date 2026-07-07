/**
 * AccountSummaryViewRepository.ts
 *
 * This file contains the aggregation pipeline for the AccountSummaryView.
 * It provides user account summaries with homework statistics, school, and class group information.
 */

import logger from "../config/logger.js";
import type { PaginationOptions, IPagination } from "../types/common.js";
import mongoose from "mongoose";
import { getModels } from "../models/modelFactory.js";

// Type for user filter
interface UserFilter {
    status?: string;
    classGroups?: string[];
    keyword?: string;
    grades?: string[];
    schools?: string[];
    subscriptions?: string[];
}

/**
 * Find user summaries by various filters with pagination
 * @param connection - Per-institution mongoose connection
 * @param filter - Filter parameters
 * @param currentUserId - Current user ID
 * @param options - Pagination options
 * @returns Promise resolving to paginated user summaries in IPagination format
 */
export const findUserSummariesByFilters = async (
    connection: mongoose.Connection,
    filter: UserFilter,
    currentUserId: string,
    options: PaginationOptions
): Promise<IPagination<any>> => {
    try {
        const { User } = getModels(connection);
        // PERFORMANCE OPTIMIZATION: Filter early with direct User collection queries
        const initialMatchConditions: any = {
            roles: { $nin: ["ADMIN"] },
            _id: { $ne: currentUserId },
        };
        if (filter.status) initialMatchConditions.status = filter.status;
        if (filter.grades && filter.grades.length > 0) initialMatchConditions.grade = { $in: filter.grades };
        if (filter.keyword) {
            initialMatchConditions.$or = [
                { username: { $regex: filter.keyword, $options: "i" } },
                { contact: { $regex: filter.keyword, $options: "i" } },
            ];
        }
        // Build pipeline with early filtering
        const pipeline: any[] = [{ $match: initialMatchConditions }];
        // Step 2: Add school filtering if needed
        if (filter.schools && filter.schools.length > 0) {
            pipeline.push(
                {
                    $lookup: {
                        from: "School",
                        localField: "schoolId",
                        foreignField: "_id",
                        as: "tempSchool",
                    },
                },
                {
                    $match: {
                        "tempSchool._id": {
                            $in: filter.schools.map((id) => new mongoose.Types.ObjectId(id)),
                        },
                    },
                },
                { $project: { tempSchool: 0 } }
            );
        }
        // Step 3: Add class group filtering if needed
        if (filter.classGroups && filter.classGroups.length > 0) {
            pipeline.push(
                {
                    $lookup: {
                        from: "ClassGroup",
                        localField: "classGroupId",
                        foreignField: "_id",
                        as: "tempClassGroup",
                    },
                },
                {
                    $match: {
                        "tempClassGroup._id": { $in: filter.classGroups.map((id) => new mongoose.Types.ObjectId(id)) },
                    },
                },
                { $project: { tempClassGroup: 0 } }
            );
        }
        // Step 4: Add subscription filtering if needed
        if (filter.subscriptions && filter.subscriptions.length > 0) {
            pipeline.push({
                $match: {
                    subscriptions: {
                        $elemMatch: {
                            status: { $in: ["active", "trialing", "wts_paid"] },
                            productIds: { $in: filter.subscriptions },
                        },
                    },
                },
            });
        }
        // Step 5: Get count efficiently before expensive operations
        const countPipeline = [...pipeline, { $count: "total" }];
        const countPromise = User.aggregate(countPipeline);
        // Step 6: Add pagination before expensive lookups
        pipeline.push({ $sort: { _id: -1 } });
        pipeline.push({ $skip: (options.page - 1) * options.limit }, { $limit: options.limit });
        // Step 7: Now add the expensive homework lookup only for paginated results
        pipeline.push({
            $lookup: {
                from: "Homework",
                let: { userId: "$_id" },
                pipeline: [
                    {
                        $match: {
                            $expr: {
                                $and: [
                                    { $eq: ["$assignedStudentId", "$$userId"] },
                                    { $eq: [{ $type: "$submittedDate" }, "date"] },
                                ],
                            },
                        },
                    },
                    {
                        $group: {
                            _id: "$assignedStudentId",
                            totalScore: { $sum: "$score" },
                            totalMaxScore: { $sum: "$maxScore" },
                            homeworkCount: { $sum: 1 },
                        },
                    },
                ],
                as: "homeworkStats",
            },
        });
        // Step 7: Add school and class group lookups for final data
        pipeline.push(
            {
                $lookup: {
                    from: "School",
                    localField: "schoolId",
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
                $lookup: {
                    from: "ClassGroup",
                    localField: "classGroupId",
                    foreignField: "_id",
                    as: "userClassGroup",
                },
            }
        );
        // Step 8: Final projection to match expected output format
        pipeline.push({
            $project: {
                id: "$_id",
                username: "$username",
                contact: "$contact",
                school: {
                    $cond: {
                        if: {
                            $or: [
                                { $eq: [{ $ifNull: ["$userSchool", null] }, null] },
                                { $eq: ["$userSchool._id", null] },
                            ],
                        },
                        then: null,
                        else: {
                            schoolId: { $toString: "$userSchool._id" },
                            name: "$userSchool.name",
                        },
                    },
                },
                grade: "$grade",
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
                status: "$status",
                // show subscription if status is active/trialing/wts_paid
                subscriptions: {
                    $map: {
                        input: {
                            $filter: {
                                input: "$subscriptions",
                                as: "sub",
                                cond: {
                                    $in: ["$$sub.status", ["active", "trialing", "wts_paid"]],
                                },
                            },
                        },
                        as: "sub",
                        in: {
                            productIds: "$$sub.productIds",
                            status: "$$sub.status",
                        },
                    },
                },
                submit_homework: {
                    $ifNull: [{ $arrayElemAt: ["$homeworkStats.homeworkCount", 0] }, 0],
                },
                percentage_score: {
                    $cond: {
                        if: {
                            $and: [
                                { $ne: [{ $arrayElemAt: ["$homeworkStats.totalMaxScore", 0] }, 0] },
                                { $ne: [{ $arrayElemAt: ["$homeworkStats.totalMaxScore", 0] }, null] },
                            ],
                        },
                        then: {
                            $toInt: {
                                $multiply: [
                                    {
                                        $divide: [
                                            { $arrayElemAt: ["$homeworkStats.totalScore", 0] },
                                            { $arrayElemAt: ["$homeworkStats.totalMaxScore", 0] },
                                        ],
                                    },
                                    100,
                                ],
                            },
                        },
                        else: 0,
                    },
                },
            },
        });
        // Execute both count and main query
        const [countResult, results] = await Promise.all([countPromise, User.aggregate(pipeline)]);
        const total = countResult.length > 0 ? countResult[0].total : 0;
        // Calculate pagination values
        const totalPages = Math.ceil(total / options.limit);
        const currentPageIndex = options.page - 1;
        const isFirst = options.page === 1;
        const isLast = options.page >= totalPages;
        const numberOfElements = results.length;
        const isEmpty = numberOfElements === 0;
        const offset = currentPageIndex * options.limit;
        // Return IPagination interface format
        return {
            content: results,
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
    } catch (error) {
        logger.error(error);
        throw error;
    }
};

/**
 * Aggregate a single user's profile with school and class groups.
 */
export const getAggregatedUserProfile = async (
    connection: mongoose.Connection,
    userId: string
): Promise<any | null> => {
    const { User } = getModels(connection);

    const pipeline = [
        { $match: { _id: userId } },
        {
            $lookup: {
                from: "School",
                localField: "schoolId",
                foreignField: "_id",
                as: "school",
            },
        },
        {
            $lookup: {
                from: "ClassGroup",
                localField: "classGroupId",
                foreignField: "_id",
                as: "classGroups",
            },
        },
        {
            $project: {
                _id: 1,
                username: 1,
                roles: 1,
                grade: 1,
                contact: 1,
                status: 1,
                school: { $arrayElemAt: ["$school", 0] },
                classGroups: "$classGroups",
                subscriptions: 1,
            },
        },
    ];

    const result = await User.aggregate(pipeline);
    return result[0] || null;
};
