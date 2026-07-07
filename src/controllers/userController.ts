import type { Request, Response } from "express";
import mongoose from "mongoose";
import { firebaseService } from "../services/firebaseService.js";
import * as encryptionUtil from "../services/encryptionService.js";
import * as AccountSummaryViewRepository from "../repository/index.js";
import logger from "../config/logger.js";
import type { InstEnum } from "../enums/inst.enum.js";
import { RoleEnum } from "../enums/role.enum.js";
import { UserStatusEnum } from "../enums/userStatus.enum.js";
import MongoConnectionManager from "../config/MongoConnectionManager.js";
import { getModels } from "../models/modelFactory.js";
import { getUserSubscriptionPlanName } from "../utils/subscriptionPlanUtils.js";
import { assignWelcomeHomework } from "../utils/assignWelcomeHomework.js";

// Type definitions
interface CreateUserRequest {
    username: string;
    password: string;
    school?: string;
    grade?: string;
    classGroups?: string[];
    contact?: string;
    roles?: RoleEnum[];
}

interface UpdateUserRequest {
    id: string;
    school?: string;
    grade?: string;
    classGroups?: string[];
    contact?: string;
    status?: UserStatusEnum;
}

interface UpdatePasswordRequest {
    userId: string;
    newPassword: string;
}

interface UserFilter {
    status?: string;
    classGroups?: string[];
    keyword?: string;
    grades?: string[];
    schools?: string[];
    subscriptions?: string[];
}

interface AuthUserResponse {
    id: string;
    username: string;
    school: string | null;
    roles: RoleEnum[];
    grade: string | null;
    contact: string | null;
    status: UserStatusEnum;
    classGroups: string[];
    subscriptionPlans: string[];
}

/**
 * Update current user profile
 */
export const updateCurrentUser = async (req: Request, res: Response) => {
    const connection = await MongoConnectionManager.getInstance().getConnection();
    const session = await connection.startSession();
    session.startTransaction();

    try {
        const userId = req.currentUser?.userId;
        const { contact, grade } = req.body;
        const { User } = getModels(connection);

        const user = await User.findOne({ _id: userId }).session(session);

        if (!user) {
            await session.abortTransaction();
            return res.status(404).json({ message: "User not found" });
        }

        if (
            (!user.grade || user.grade === "") &&
            !user.roles.includes(RoleEnum.ADMIN) &&
            grade &&
            process.env.ENABLE_WELCOME_EXERCISE === "true"
        ) {
            await assignWelcomeHomework(connection, grade, user.id, session);
        }

        // Update user details
        user.contact = contact;
        user.grade = grade;
        user._currentUser = req.currentUser;
        await user.save({ session });

        await session.commitTransaction();

        res.status(200).json({ message: "User updated successfully" });
    } catch (error: any) {
        await session.abortTransaction();
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    } finally {
        session.endSession();
    }
};

/**
 * Create a new user
 */
export const createUser = async (req: Request, res: Response) => {
    const institutionId = req.currentUser?.institutionId as InstEnum;
    const connection = await MongoConnectionManager.getInstance().getConnection();
    const session = await connection.startSession();
    session.startTransaction();

    try {
        const {
            username,
            password,
            school,
            classGroups,
            grade,
            roles = [RoleEnum.USER],
        } = req.body as CreateUserRequest;
        const { User } = getModels(connection);

        // Validate user data
        const existingUser = await User.findOne({
            username,
        }).session(session);
        if (existingUser) {
            await session.abortTransaction();
            return res.status(400).json({ message: "Username already exists" });
        }

        // Create user in Firebase

        const uid = await firebaseService.createFirebaseUser({ username, password }, institutionId, roles);

        // Create user in MongoDB
        const user = new User({
            _id: uid,
            username,
            roles,
            classGroupId: classGroups ? classGroups.map((id) => new mongoose.Types.ObjectId(id)) : [],
            schoolId: school ? new mongoose.Types.ObjectId(school) : null,
            grade,
            status: UserStatusEnum.ACTIVATED,
        });

        user._currentUser = req.currentUser;

        await user.save({ session });

        if (grade && process.env.ENABLE_WELCOME_EXERCISE === "true") {
            await assignWelcomeHomework(connection, grade, uid, session);
        }

        await session.commitTransaction();

        res.status(201).json({
            message: "User created successfully",
            userId: uid,
        });
    } catch (error: any) {
        await session.abortTransaction();
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    } finally {
        session.endSession();
    }
};

export const getCurrentUser = async (req: Request, res: Response<AuthUserResponse>) => {
    try {
        const connection = await MongoConnectionManager.getInstance().getConnection();

        const userId = req.currentUser?.userId as string;
        const user = await AccountSummaryViewRepository.getAggregatedUserProfile(connection, userId);
        if (!user) {
            return res.sendStatus(404);
        }
        res.status(200).json({
            id: user._id,
            username: user.username,
            school: user.school ? user.school.name : null,
            roles: user.roles,
            grade: user.grade,
            contact: user.contact,
            status: user.status,
            classGroups: Array.isArray(user.classGroups) ? user.classGroups.map((cg: any) => cg.name) : [],
            subscriptionPlans: user.subscriptions?.map((sub: any) => getUserSubscriptionPlanName(sub)).flat() || [],
        });
    } catch (error: any) {
        logger.error(error);
        res.sendStatus(500);
    }
};

export const getUserById = async (req: Request, res: Response) => {
    try {
        const institutionId = req.currentUser?.institutionId as InstEnum;
        const connection = await MongoConnectionManager.getInstance().getConnection();

        const userId = req.params.id as string;
        const user = await AccountSummaryViewRepository.getAggregatedUserProfile(connection, userId);
        if (!user) {
            return res.sendStatus(404);
        }
        res.status(200).json({
            id: user._id,
            username: user.username,
            school: user.school
                ? {
                      schoolId: user.school._id.toString(),
                      name: user.school.name,
                  }
                : null,
            roles: user.roles,
            grade: user.grade,
            contact: user.contact,
            status: user.status,
            classGroups: Array.isArray(user.classGroups)
                ? user.classGroups.map((cg: any) => ({
                      classGroupId: cg._id.toString(),
                      name: cg.name,
                  }))
                : [],
        });
    } catch (error: any) {
        logger.error(error);
        res.sendStatus(500);
    }
};
/**
 * Get authenticated user with additional information
 */
export const getAuthUserResponse = async (req: Request, res: Response) => {
    try {
        const connection = await MongoConnectionManager.getInstance().getConnection();
        const { User, School, ClassGroup } = getModels(connection);

        const userId = req.currentUser?.userId;
        const user = await User.findOne({ _id: userId });

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        // Get school information
        const school = user.schoolId ? await School.findById(user.schoolId) : null;

        // Get class group names
        const classGroupIds = user.classGroupId || [];
        const classGroups = classGroupIds.length > 0 ? await ClassGroup.find({ _id: { $in: classGroupIds } }) : [];

        const response = {
            id: user.id,
            username: user.username,
            school: school ? school.name : null,
            roles: user.roles,
            grade: user.grade,
            contact: user.contact,
            status: user.status,
            classGroups: classGroups.map((cg) => cg.name),
        };

        res.status(200).json(response);
    } catch (error: any) {
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

/**
 * Get users with filtering and pagination
 */
export const getUsersByFilters = async (req: Request, res: Response) => {
    try {
        const { status, classGroups, keyword, grades, schools, subscriptions, page = 1, limit = 25 } = req.query;

        const filter: UserFilter = {
            status: (status as string) || "",
            classGroups: classGroups ? (classGroups as string).split(",") : [],
            keyword: (keyword as string) || "",
            grades: grades ? (grades as string).split(",") : [],
            schools: schools ? (schools as string).split(",") : [],
            subscriptions: subscriptions ? (subscriptions as string).split(",") : [],
        };

        const options = {
            page: parseInt(page as string) + 1,
            limit: parseInt(limit as string),
        };

        const connection = await MongoConnectionManager.getInstance().getConnection();

        const users = await AccountSummaryViewRepository.findUserSummariesByFilters(
            connection,
            filter,
            req.currentUser?.userId as string,
            options
        );

        res.status(200).json(users);
    } catch (error: any) {
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

/**
 * Update user password by admin
 */
export const updateAdminUserPassword = async (req: Request, res: Response) => {
    const connection = await MongoConnectionManager.getInstance().getConnection();
    const session = await connection.startSession();
    session.startTransaction();

    try {
        const { userId, newPassword } = req.body as UpdatePasswordRequest;
        const adminId = req.currentUser?.userId;
        const { User } = getModels(connection);

        // Decrypt password
        const rawPassword = encryptionUtil.decryptPassword(newPassword);

        // Validate password
        if (rawPassword.length < 6) {
            await session.abortTransaction();
            return res.status(400).json({ message: "Password must be at least 6 characters long" });
        }

        // Get user
        const user = await User.findOne({ _id: userId }).session(session);
        if (!user) {
            await session.abortTransaction();
            return res.status(404).json({ message: "User not found" });
        }

        // Update password reset info
        user.pwResetAt = new Date();
        user.pwResetBy = adminId!;
        user._currentUser = req.currentUser;
        await user.save({ session });

        // Update Firebase password
        await firebaseService.adminUpdateUserPassword(userId, rawPassword);

        await session.commitTransaction();

        res.status(200).json({ message: "User password updated successfully" });
    } catch (error: any) {
        await session.abortTransaction();
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    } finally {
        session.endSession();
    }
};

/**
 * Update current user's password
 */
export const updateCurrentUserPassword = async (req: Request, res: Response) => {
    const connection = await MongoConnectionManager.getInstance().getConnection();
    const session = await connection.startSession();
    session.startTransaction();

    try {
        const { newPassword } = req.body;
        const userId = req.currentUser?.userId;
        const { User } = getModels(connection);

        if (!userId) {
            await session.abortTransaction();
            return res.status(401).json({ message: "Authentication required" });
        }

        // Decrypt password
        const rawPassword = encryptionUtil.decryptPassword(newPassword);

        // Validate password
        if (rawPassword.length < 6) {
            await session.abortTransaction();
            return res.status(400).json({ message: "Password must be at least 6 characters long" });
        }

        // Get user
        const user = await User.findOne({ _id: userId }).session(session);
        if (!user) {
            await session.abortTransaction();
            logger.error(`User not found when updating password: ${userId}`);
            return res.status(404).json({ message: "User not found" });
        }

        // Update password reset info
        user.pwResetAt = new Date();
        user.pwResetBy = userId;
        user._currentUser = req.currentUser;
        await user.save({ session });

        // Update Firebase password
        await firebaseService.adminUpdateUserPassword(userId, rawPassword);

        await session.commitTransaction();
        res.status(200).json({ message: "User password updated successfully" });
    } catch (error: any) {
        await session.abortTransaction();
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    } finally {
        session.endSession();
    }
};

/**
 * Get user options for dropdown menus
 */
export const findAllUserOptions = async (req: Request, res: Response) => {
    try {
        console.log("safa");
        const connection = await MongoConnectionManager.getInstance().getConnection();
        const { User } = getModels(connection);

        const { classGroupIds, schoolIds, grades, subscriptions } = req.query;

        const query: any = {
            status: UserStatusEnum.ACTIVATED,
            roles: { $ne: RoleEnum.ADMIN },
        };

        // Convert query string parameters to arrays
        const classGroupIdList = classGroupIds
            ? (classGroupIds as string).split(",").map((id) => new mongoose.Types.ObjectId(id))
            : [];

        const schoolIdList = schoolIds
            ? (schoolIds as string).split(",").map((id) => new mongoose.Types.ObjectId(id))
            : [];

        const gradeList = grades ? (grades as string).split(",") : [];

        const subscriptionList = subscriptions ? (subscriptions as string).split(",") : [];

        if (classGroupIdList.length > 0) {
            query.classGroupId = { $in: classGroupIdList };
        }

        if (schoolIdList.length > 0) {
            query.schoolId = { $in: schoolIdList };
        }

        if (gradeList.length > 0) {
            query.grade = { $in: gradeList };
        }

        if (subscriptionList.length > 0) {
            query.subscriptions = {
                $elemMatch: {
                    status: { $in: ["active", "trialing", "wts_paid"] },
                    productIds: { $in: subscriptionList },
                },
            };
        }

        // Fetch users matching the criteria
        const users = await User.find(query).select("username _id");

        // Map to options format
        const userOptions = users.map((user) => ({
            label: user.username,
            value: user.id,
        }));

        res.status(200).json(userOptions);
    } catch (error: any) {
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

/**
 * Update multiple users in a batch
 */
export const updateUserList = async (req: Request, res: Response) => {
    const connection = await MongoConnectionManager.getInstance().getConnection();
    const session = await connection.startSession();
    session.startTransaction();

    try {
        const userUpdateRequests = req.body as UpdateUserRequest[];
        const { User } = getModels(connection);

        // Extract all user IDs for batch retrieval
        const userIds = userUpdateRequests.map((request) => request.id);
        // Find all users that need to be updated
        const users = await User.find({
            _id: { $in: userIds },
        });

        // Create a map for quick lookup by ID
        // Create a map for quick user lookup
        const userMap = new Map<string, any>();
        users.forEach((user) => userMap.set(user.id, user));

        // Process each update request sequentially
        for (const request of userUpdateRequests) {
            const user = userMap.get(request.id);

            if (!user) {
                logger.warn(`User with ID ${request.id} not found, skipping update`);
                continue;
            }

            try {
                if (
                    (!user.grade || user.grade === "") &&
                    !user.roles.includes(RoleEnum.ADMIN) &&
                    request.grade &&
                    process.env.ENABLE_WELCOME_EXERCISE === "true"
                ) {
                    await assignWelcomeHomework(connection, request.grade, user.id, session);
                }

                // Update user fields
                if (request.status !== undefined) {
                    user.status = request.status;
                }

                // Update school reference
                user.schoolId = request.school ? new mongoose.Types.ObjectId(request.school) : null;

                // Update class groups
                user.classGroupId = request.classGroups
                    ? request.classGroups.map((id) => new mongoose.Types.ObjectId(id))
                    : [];

                // Update grade and contact
                user.grade = request.grade || null;
                user.contact = request.contact || null;

                // Set current user for audit
                user._currentUser = req.currentUser;

                // Save the updated user
                await user.save({ session });
            } catch (error) {
                logger.error(`Error updating user ${user.id}: ${error}`);
                throw error; // Propagate error to trigger transaction rollback
            }
        }

        await session.commitTransaction();
        res.status(200).json({ message: "User list updated successfully" });
    } catch (error: any) {
        await session.abortTransaction();
        logger.error(error);
        res.status(500).json({ message: "Server error", error: error.message });
    } finally {
        session.endSession();
    }
};

/**
 * Delete multiple users
 */
export const deleteUserList = async (req: Request, res: Response) => {
    const connection = await MongoConnectionManager.getInstance().getConnection();
    const session = await connection.startSession();
    session.startTransaction();

    try {
        const { User, Homework } = getModels(connection);
        const userIds = req.body.userIds as string[];

        //delete user homework assignments
        for (const userId of userIds) {
            await firebaseService.deleteFirebaseUser(userId);

            await Homework.deleteMany({ assignedStudentId: userId })
                .set("_currentUser", req.currentUser)
                .session(session);
        }

        // Then delete from MongoDB
        const result = await User.deleteMany({
            _id: { $in: userIds },
        })
            .session(session)
            .set({ _currentUser: req.currentUser });

        await session.commitTransaction();

        res.status(200).json({
            message: "User list deleted successfully",
            count: result.deletedCount,
        });
    } catch (error: any) {
        await session.abortTransaction();
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    } finally {
        session.endSession();
    }
};
