import type { NextFunction, Request, Response } from "express";
import { RoleEnum } from "../enums/role.enum.js";
import MongoConnectionManager from "../config/MongoConnectionManager.js";
import { getModels } from "../models/modelFactory.js";
import logger from "../config/logger.js";

/*
 * Middleware to check if the user has the required roles by fetching from database
 * Usage: checkHasRoles(['admin', 'editor'])
 */

export const requireAdmin = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    {
        const userRoles = req.currentUser?.roles || [];
        const hasRole = userRoles.includes(RoleEnum.ADMIN);
        if (!hasRole) {
            res.status(403).json({ message: "Forbidden: Insufficient role" });
            return;
        }
        next();
    }
};

/*
 * Middleware to check if the user is either an admin or teacher
 * Usage: requireTeacherOrAdmin
 */
export const requireTeacherOrAdmin = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const userId = req.currentUser?.userId;
        if (!userId) {
            res.status(401).json({ message: "Unauthorized: User ID not found" });
            return;
        }

        const connection = await MongoConnectionManager.getInstance().getConnection();
        const { User } = getModels(connection);

        const user = await User.findById(userId).select("roles").lean();
        if (!user) {
            res.status(404).json({ message: "User not found" });
            return;
        }

        const userRoles = user.roles || [];
        const hasRole = userRoles.includes(RoleEnum.ADMIN) || userRoles.includes(RoleEnum.TEACHER);
        if (!hasRole) {
            res.status(403).json({ message: "Forbidden: Insufficient role. Admin or Teacher access required." });
            return;
        }
        next();
    } catch (error) {
        logger.error(`Error in requireTeacherOrAdmin middleware: ${error}`);
        res.status(500).json({ message: "Internal server error" });
    }
};
