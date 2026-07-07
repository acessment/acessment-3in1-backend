/**
 * @swagger
 * tags:
 *   name: Users
 *   description: User management endpoints
 */

import { Router } from "express";
import multer from "multer";
import {
    createUser,
    updateCurrentUser,
    getCurrentUser,
    getUsersByFilters,
    updateAdminUserPassword,
    updateCurrentUserPassword,
    findAllUserOptions,
    updateUserList,
    deleteUserList,
    getUserById,
} from "../controllers/userController.js";
import {
    createUserValidator,
    updateCurrentUserValidator,
    updatePasswordValidator,
    updateAdminUserPasswordValidator,
    updateUserListValidator,
    userIdParamValidator,
    userSummaryQueryValidator,
    userOptionsQueryValidator,
    userExcelQueryValidator,
} from "../validators/userValidator.js";
import { handleValidationErrors } from "../middlewares/validationHandler.js";
import { getUserTemplate, importUsersFromExcel, exportUsersToExcel } from "../services/excelService.js";
import { requireAdmin, requireTeacherOrAdmin } from "../middlewares/checkHasRoles.js";
import { clearSession } from "../controllers/authController.js";
// Setup multer for file upload
const storage = multer.memoryStorage();
const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB limit
        files: 1,
    },
    fileFilter: (req, file, callback) => {
        const allowedMimes = [
            "application/vnd.ms-excel",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "application/octet-stream",
        ];
        if (allowedMimes.includes(file.mimetype)) {
            callback(null, true);
        } else {
            callback(new Error("Invalid file type. Only Excel files are allowed."));
        }
    },
});
const router = Router();

/**
 * @swagger
 * /api/users/current:
 *   get:
 *     summary: Get current user profile
 *     description: Retrieve the profile information of the currently authenticated user
 *     tags: [Users]
 *     responses:
 *       200:
 *         description: Current user profile
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/User'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get("/current", getCurrentUser);

/**
 * @swagger
 * /api/users/current:
 *   put:
 *     summary: Update current user profile
 *     description: Update the profile information of the currently authenticated user
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: "John Doe"
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "john.doe@example.com"
 *     responses:
 *       200:
 *         description: User profile updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/User'
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.put("/current", updateCurrentUserValidator, handleValidationErrors, updateCurrentUser);

/**
 * @swagger
 * /api/users/current/password:
 *   put:
 *     summary: Change current user password
 *     description: Update the password for the currently authenticated user
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               currentPassword:
 *                 type: string
 *                 format: password
 *                 description: Current password
 *               newPassword:
 *                 type: string
 *                 format: password
 *                 description: New password
 *               confirmPassword:
 *                 type: string
 *                 format: password
 *                 description: Confirm new password
 *             required:
 *               - currentPassword
 *               - newPassword
 *               - confirmPassword
 *     responses:
 *       200:
 *         description: Password updated successfully
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.put("/current/password", updatePasswordValidator, handleValidationErrors, updateCurrentUserPassword);

// Admin user management endpoints

router.post("/", requireAdmin, createUserValidator, handleValidationErrors, createUser);
router.get("/options", requireAdmin, userOptionsQueryValidator, handleValidationErrors, findAllUserOptions);

router.put(
    "/admin/password",
    requireAdmin,
    updateAdminUserPasswordValidator,
    handleValidationErrors,
    updateAdminUserPassword
);
router.put("/list", requireAdmin, updateUserListValidator, handleValidationErrors, updateUserList);
router.delete("/list", requireAdmin, deleteUserList);

// Filtered queries
router.get("/summary", requireAdmin, userSummaryQueryValidator, handleValidationErrors, getUsersByFilters);
router.get("/:id", requireTeacherOrAdmin, userIdParamValidator, handleValidationErrors, getUserById); // Temporary, to be replaced with admin user detail endpoint

router.get("/excel/template", requireAdmin, userExcelQueryValidator, handleValidationErrors, getUserTemplate); // Temporary, to be replaced with admin user template endpoint

router.get("/excel", requireAdmin, userExcelQueryValidator, handleValidationErrors, exportUsersToExcel); // Temporary, to be replaced with admin user template endpoint

router.post(
    "/excel",
    requireAdmin,
    userExcelQueryValidator,
    handleValidationErrors,
    upload.single("file"),
    importUsersFromExcel
); // Temporary, to be replaced with admin user import endpoint

router.post("/current/logout", clearSession);
// Single user operations

export const userRouter = router;
