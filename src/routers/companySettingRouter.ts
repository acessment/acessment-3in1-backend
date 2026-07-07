import { Router } from "express";
import {
    createCompanySetting,
    getCompanySettings,
    updateCompanySetting,
    deleteCompanySetting,
} from "../controllers/companySettingController.js";
import {
    createCompanySettingValidator,
    updateCompanySettingValidator,
    deleteCompanySettingValidator,
} from "../validators/companySettingValidator.js";
import { handleValidationErrors } from "../middlewares/validationHandler.js";
import { requireAdmin } from "../middlewares/checkHasRoles.js";

const router = Router();

router.post("/", requireAdmin, createCompanySettingValidator, handleValidationErrors, createCompanySetting);
router.get("/current", getCompanySettings);
router.put(
    "/:institutionId",
    requireAdmin,
    updateCompanySettingValidator,
    handleValidationErrors,
    updateCompanySetting
);
router.delete(
    "/:institutionId",
    requireAdmin,
    deleteCompanySettingValidator,
    handleValidationErrors,
    deleteCompanySetting
);

export const companySettingRouter = router;
