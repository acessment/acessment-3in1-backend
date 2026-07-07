import type { Request, Response } from "express";
import MongoConnectionManager from "../config/MongoConnectionManager.js";
import { getModels } from "../models/modelFactory.js";

export const getAuditTrailSummaries = async (
    req: Request<
        {},
        {},
        {},
        {
            entityTypes?: string;
            studentIds?: string;
            startDate?: string;
            endDate?: string;
            keyword?: string;
            page?: string;
            size?: string;
        }
    >,
    res: Response
) => {
    try {
        const connection = await MongoConnectionManager.getInstance().getConnection();
        const { AuditTrail } = getModels(connection);
        const { entityTypes, studentIds, startDate, endDate, page = "1", size = "25", keyword } = req.query;
        // Parse pagination params
        const pageNum = Math.max(Number(page), 1);
        const pageSize = Math.max(Number(size), 1);

        const match: any = {};
        if (entityTypes) {
            const entityTypesArray = entityTypes.split(",").map((type) => type.trim());
            match.entityType = { $in: entityTypesArray };
        }
        if (startDate || endDate) {
            match.createdAt = {};
            if (startDate) match.createdAt.$gte = new Date(startDate);
            if (endDate) match.createdAt.$lte = new Date(endDate);
        }

        if (keyword) {
            match.action = { $regex: keyword, $options: "i" };
        }

        const pipeline: any[] = [
            { $match: match },
            {
                $lookup: {
                    from: "User",
                    localField: "actionBy",
                    foreignField: "_id",
                    as: "user",
                },
            },
            { $unwind: "$user" },
        ];

        if (studentIds) {
            const idsArray = studentIds.split(",").map((id) => id.trim());
            pipeline.push({ $match: { "user._id": { $in: idsArray } } });
        }

        // Count pipeline for total elements
        const countPipeline = [...pipeline, { $count: "total" }];

        // Pagination
        pipeline.push({ $sort: { createdAt: -1 } });
        pipeline.push({ $skip: (pageNum - 1) * pageSize }, { $limit: pageSize });

        // Projection
        pipeline.push({
            $project: {
                _id: 0,
                id: "$_id",
                entityType: 1,
                actionType: 1,
                action: 1,
                createdAt: 1,
                "user.username": 1,
                "user.id": 1,
            },
        });

        // Run both queries in parallel
        const [countResult, results] = await Promise.all([
            AuditTrail.aggregate(countPipeline),
            AuditTrail.aggregate(pipeline),
        ]);
        const total = countResult.length > 0 ? countResult[0].total : 0;
        const totalPages = Math.ceil(total / pageSize);
        const currentPageIndex = pageNum - 1;
        const isFirst = pageNum === 1;
        const isLast = pageNum >= totalPages;
        const numberOfElements = results.length;
        const isEmpty = numberOfElements === 0;
        const offset = currentPageIndex * pageSize;

        // Return in IPagination format
        res.status(200).json({
            content: results,
            pageable: {
                pageNumber: currentPageIndex,
                pageSize: pageSize,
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
            size: pageSize,
            number: currentPageIndex,
            sort: { unsorted: true, sorted: false, empty: true },
            empty: isEmpty,
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};
