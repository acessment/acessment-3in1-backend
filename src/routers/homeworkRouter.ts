/**
 * @swagger
 * tags:
 *   name: Homeworks
 *   description: Homework management endpoints
 */

import { Router } from "express";
import {
    getHomeworkDetailById,
    deleteHomework,
    getCurrentUserHomeworkSummaries,
    getUserHomeworkList,
    getAllHomeworkSummaries,
    submitMarking,
    getMarkingDetailById,
    submitHomework,
    createHomeworkList,
} from "../controllers/homeworkController.js";
import {
    createHomeworkListValidator,
    submitHomeworkValidator,
    submitMarkingValidator,
    deleteHomeworkValidator,
    getMarkingDetailByIdValidator,
    getCurrentUserHomeworkSummariesValidator,
    getUserHomeworkListValidator,
    getHomeworkDetailByIdValidator,
    getAllHomeworkSummariesValidator,
} from "../validators/homeworkValidator.js";
import { handleValidationErrors } from "../middlewares/validationHandler.js";
import { requireAdmin, requireTeacherOrAdmin } from "../middlewares/checkHasRoles.js";

const router = Router();

/**
 * @swagger
 * /api/homeworks/user/current:
 *   get:
 *     summary: Get current user's homework list
 *     description: Retrieve homework assignments for the currently authenticated user
 *     tags: [Homeworks]
 *     responses:
 *       200:
 *         description: List of homework assignments
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Homework'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get("/user/current", getUserHomeworkListValidator, handleValidationErrors, getUserHomeworkList);

/**
 * @swagger
 * /api/homeworks/list:
 *   post:
 *     summary: Create multiple homework assignments
 *     description: Create a list of homework assignments in batch
 *     tags: [Homeworks]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               homeworks:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     title:
 *                       type: string
 *                       example: "Math Assignment 1"
 *                     description:
 *                       type: string
 *                       example: "Complete exercises 1-10"
 *                     dueDate:
 *                       type: string
 *                       format: date-time
 *                     exerciseId:
 *                       type: string
 *                     pointsTotal:
 *                       type: integer
 *                       example: 100
 *     responses:
 *       201:
 *         description: Homework assignments created successfully
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.post("/list", createHomeworkListValidator, handleValidationErrors, createHomeworkList);
/**
 * @swagger
 * /api/homeworks/summaries:
 *   get:
 *     summary: Get all homework summaries (Admin only)
 *     description: Retrieve summary information for all homework assignments
 *     tags: [Homeworks]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: List of homework summaries
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Homework'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get(
    "/summaries",
    requireAdmin,
    getAllHomeworkSummariesValidator,
    handleValidationErrors,
    getAllHomeworkSummaries
);

/**
 * @swagger
 * /api/homeworks/user/{userId}/summaries:
 *   get:
 *     summary: Get user homework summaries
 *     description: Retrieve homework summaries for a specific user
 *     tags: [Homeworks]
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID
 *     responses:
 *       200:
 *         description: User homework summaries
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Homework'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get(
    "/user/:userId/summaries",
    getCurrentUserHomeworkSummariesValidator,
    handleValidationErrors,
    getCurrentUserHomeworkSummaries
);

/**
 * @swagger
 * /api/homeworks/{id}:
 *   get:
 *     summary: Get homework details by ID
 *     description: Retrieve detailed information about a specific homework assignment
 *     tags: [Homeworks]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Homework ID
 *     responses:
 *       200:
 *         description: Homework details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Homework'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get("/:id", getHomeworkDetailByIdValidator, handleValidationErrors, getHomeworkDetailById);

router.put("/submit", submitHomeworkValidator, handleValidationErrors, submitHomework);

router.put("/:id/marking", requireTeacherOrAdmin, submitMarkingValidator, handleValidationErrors, submitMarking);
router.get(
    "/:id/marking",
    requireTeacherOrAdmin,
    getMarkingDetailByIdValidator,
    handleValidationErrors,
    getMarkingDetailById
);

router.delete("/list", requireAdmin, deleteHomeworkValidator, handleValidationErrors, deleteHomework);

export default router;
