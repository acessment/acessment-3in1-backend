/**
 * @swagger
 * tags:
 *   name: Exercises
 *   description: Exercise management endpoints (Admin only)
 */

import { Router } from "express";
import {
    createExercise,
    getExercises,
    getExerciseById,
    updateExercise,
    deleteExercise,
    deleteExercises,
} from "../controllers/exerciseController.js";
import {
    createExerciseValidator,
    updateExerciseValidator,
    getExercisesValidator,
    getExerciseByIdValidator,
    deleteExerciseValidator,
    deleteExercisesValidator,
} from "../validators/exerciseValidator.js";
import { handleValidationErrors } from "../middlewares/validationHandler.js";
import { requireAdmin } from "../middlewares/checkHasRoles.js";

const router = Router();

router.use(requireAdmin);

router.post("/", createExerciseValidator, handleValidationErrors, createExercise);

router.get("/summary", getExercisesValidator, handleValidationErrors, getExercises);
router.get("/:id", getExerciseByIdValidator, handleValidationErrors, getExerciseById);

router.put("/:id", updateExerciseValidator, handleValidationErrors, updateExercise);

router.delete("/list", deleteExercisesValidator, handleValidationErrors, deleteExercises);
router.delete("/:id", deleteExerciseValidator, handleValidationErrors, deleteExercise);

export default router;
