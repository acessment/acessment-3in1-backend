// Apply protected routes
import exerciseRouter from "./routers/exerciseRouter.js";
import homeworkRouter from "./routers/homeworkRouter.js";
import { userRouter } from "./routers/userRouter.js";
import { schoolRouter } from "./routers/schoolRouter.js";
import { classGroupRouter } from "./routers/classGroupRouter.js";
import { companySettingRouter } from "./routers/companySettingRouter.js";
import { auditTrailRouter } from "./routers/auditTrailRouter.js";
import { generatorRouter } from "./routers/generatorRouter.js";
import express from "express";

const secureRouter = express.Router();

secureRouter.use("/exercises", exerciseRouter);
secureRouter.use("/homeworks", homeworkRouter);
secureRouter.use("/users", userRouter);
secureRouter.use("/schools", schoolRouter);
secureRouter.use("/class-groups", classGroupRouter);
secureRouter.use("/company-settings", companySettingRouter);
secureRouter.use("/audit-trails", auditTrailRouter);
secureRouter.use("/generate", generatorRouter);

export default secureRouter;
