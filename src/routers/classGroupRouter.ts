import { Router } from "express";
import {
    createClassGroup,
    getClassGroups,
    getClassGroupById,
    updateClassGroup,
    deleteClassGroup,
} from "../controllers/classGroupController.js";
import {
    createClassGroupValidator,
    getClassGroupByIdValidator,
    updateClassGroupValidator,
    deleteClassGroupValidator,
} from "../validators/classGroupValidator.js";
import { handleValidationErrors } from "../middlewares/validationHandler.js";
import { requireAdmin, requireTeacherOrAdmin } from "../middlewares/checkHasRoles.js";

const router = Router();

router.get("/", requireTeacherOrAdmin, getClassGroups);

router.use(requireAdmin);

router.post("/", createClassGroupValidator, handleValidationErrors, createClassGroup);
router.get("/:id", getClassGroupByIdValidator, handleValidationErrors, getClassGroupById);
router.put("/:id", updateClassGroupValidator, handleValidationErrors, updateClassGroup);
router.delete("/:id", deleteClassGroupValidator, handleValidationErrors, deleteClassGroup);

export const classGroupRouter = router;
