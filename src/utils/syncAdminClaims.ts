import admin from "firebase-admin";
import { RoleEnum } from "../enums/role.enum.js";
import logger from "../config/logger.js";
import MongoConnectionManager from "../config/MongoConnectionManager.js";
import { getModels } from "../models/modelFactory.js";

//sync firebase jwt claims to db for admin user (for new institution or new site)
export const syncAdminClaims = async () => {
    try {
        const connection = await MongoConnectionManager.getInstance().getConnection();
        const { User } = getModels(connection);
        // find admin users without async admin claims
        const users = await User.find({ roles: { $in: [RoleEnum.ADMIN] }, addedClaims: { $ne: true } });

        for (const user of users) {
            await admin.auth().setCustomUserClaims(user.id, {
                roles: user.roles.map((role) => role.toString()),
                userId: user.id,
            });
            user.addedClaims = true;
            await user.save();
            logger.info(`updated user ${user.username} claims`);
        }
        logger.info("Finished updating admin user claims");
    } catch (error) {
        logger.error(error);
        throw new Error("can not sync Admin Claim");
    }
};
