/**
 * @swagger
 * tags:
 *   name: Audit Trails
 *   description: System audit trail and activity logging endpoints
 */

import { Router } from "express";
import { getAuditTrailSummaries } from "../controllers/auditTrailController.js";
import { getAuditTrailSummariesValidator } from "../validators/auditTrailValidator.js";
import { handleValidationErrors } from "../middlewares/validationHandler.js";
import { requireAdmin } from "../middlewares/checkHasRoles.js";

const router = Router();
router.use(requireAdmin);

/**
 * @swagger
 * /api/audit-trails:
 *   get:
 *     summary: Get audit trail summaries
 *     description: Retrieve audit trail records with filtering and pagination
 *     tags: [Audit Trails]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 0
 *           default: 0
 *         description: Page number (0-indexed)
 *       - in: query
 *         name: size
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *         description: Number of items per page
 *       - in: query
 *         name: entityType
 *         schema:
 *           type: string
 *           enum: [School, USER, ClassGroup, Exercise, Homework]
 *         description: Filter by entity type
 *       - in: query
 *         name: actionType
 *         schema:
 *           type: string
 *           enum: [CREATE, UPDATE, DELETE]
 *         description: Filter by action type
 *       - in: query
 *         name: userId
 *         schema:
 *           type: string
 *         description: Filter by user ID
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Start date for filtering (ISO format)
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: End date for filtering (ISO format)
 *     responses:
 *       200:
 *         description: Audit trail summaries with pagination
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/PaginationResponse'
 *                 - type: object
 *                   properties:
 *                     content:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/AuditTrail'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get("/", getAuditTrailSummariesValidator, handleValidationErrors, getAuditTrailSummaries);

export const auditTrailRouter = router;
