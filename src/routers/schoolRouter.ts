import { Router } from "express";
import {
    createSchool,
    getSchools,
    getSchoolById,
    updateSchool,
    deleteSchool,
} from "../controllers/schoolController.js";
import {
    createSchoolValidator,
    getSchoolByIdValidator,
    updateSchoolValidator,
    deleteSchoolValidator,
} from "../validators/schoolValidator.js";
import { handleValidationErrors } from "../middlewares/validationHandler.js";
import { requireAdmin } from "../middlewares/checkHasRoles.js";
import { requireTeacherOrAdmin } from "../middlewares/checkHasRoles.js";

const router = Router();
router.get("/", requireTeacherOrAdmin, getSchools);
router.use(requireAdmin);

router.post("/", createSchoolValidator, handleValidationErrors, createSchool);

router.get("/:id", getSchoolByIdValidator, handleValidationErrors, getSchoolById);
router.put("/:id", updateSchoolValidator, handleValidationErrors, updateSchool);
router.delete("/:id", deleteSchoolValidator, handleValidationErrors, deleteSchool);

export const schoolRouter = router;
