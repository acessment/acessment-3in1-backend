import xlsx from "xlsx";
import type { Request, Response } from "express";
import { Types } from "mongoose";
import { firebaseService } from "./firebaseService.js";
import logger from "../config/logger.js";
import type { InstEnum } from "../enums/inst.enum.js";
import { RoleEnum } from "../enums/role.enum.js";
import { UserStatusEnum } from "../enums/userStatus.enum.js";
import * as s3Utils from "./s3Service.js";
import { Grade } from "../enums/grade.enum.js";
import MongoConnectionManager from "../config/MongoConnectionManager.js";
import { getModels } from "../models/modelFactory.js";

// Helper function to validate Excel column headers
const validateHeaders = (worksheet: xlsx.WorkSheet, requiredHeaders: string[]): boolean => {
    const headers = xlsx.utils.sheet_to_json(worksheet, {
        header: 1,
    })[0] as string[];
    console.log("Extracted headers:", headers);
    return requiredHeaders.every((header) => headers.includes(header));
};

// Type definitions
interface CreateUserRequest {
    username: string;
    password: string;
    school?: string;
    grade?: string;
    classGroups?: string[];
    contact?: string;
}

interface ExcelUserData {
    id: string;
    username: string;
    grade: string;
    school: string;
    classGroups: string;
    status: UserStatusEnum;
    contact: string;
}

/**
 * Parse Excel file to extract user data
 * @param fileBuffer Excel file buffer
 * @returns Array of user data for creation
 */
export const parseExcel = (fileBuffer: Buffer): CreateUserRequest[] => {
    // Read Excel file
    const workbook = xlsx.read(fileBuffer, { type: "buffer" });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];

    // Validate headers
    const requiredHeaders = ["username", "password", "school", "grade"];
    if (!validateHeaders(worksheet, requiredHeaders)) {
        throw new Error("Invalid Excel format. Required headers missing.");
    }

    // Convert to JSON
    const rows = xlsx.utils.sheet_to_json(worksheet) as any[];

    // Transform to user data format
    return rows.map((row) => ({
        username: row.username,
        password: row.password,
        school: row.school || undefined,
        grade: row.grade || undefined,
        classGroups: row.classGroups
            ? String(row.classGroups)
                  .split(",")
                  .map((cg: string) => cg.trim())
            : undefined,
        contact: row.contact || undefined,
    }));
};

/**
 * Generate template for user import
 * @returns Excel file buffer
 */
export const getUserTemplate = async (req: Request, res: Response) => {
    try {
        const institutionId = req.currentUser?.institutionId as InstEnum;
        const importUserTemplateKey = "templates/import_users_template.xlsx";
        // Synchronously get file from S3 (assume s3Utils.getFile returns Buffer)
        const bytes = await s3Utils.getFile(importUserTemplateKey, institutionId);

        res.send(bytes);
    } catch (e) {
        logger.error(e);
        throw new Error("Failed to export user template");
    }
};

/**
 * Generate Excel file from user data
 * @param users Array of user data for export
 * @returns Excel file buffer
 */
export const generateUserExcelFile = (users: ExcelUserData[]): Buffer => {
    // Transform data for Excel
    const data = users.map((user) => ({
        ID: user.id,
        Username: user.username,
        Grade: user.grade || "",
        School: user.school || "",
        "Class Groups": user.classGroups || "",
        Status: user.status,
        Contact: user.contact || "",
    }));

    // Create workbook and worksheet
    const workbook = xlsx.utils.book_new();
    const worksheet = xlsx.utils.json_to_sheet(data);

    // Add to workbook
    xlsx.utils.book_append_sheet(workbook, worksheet, "Users");

    // Generate Excel buffer
    return xlsx.write(workbook, { bookType: "xlsx", type: "buffer" });
};

// Import users from Excel file
export const importUsersFromExcel = async (req: Request, res: Response) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "No file uploaded" });
        }

        // Read Excel file
        const workbook = xlsx.read(req.file.buffer, { type: "buffer" });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];

        // Validate headers
        const requiredHeaders = ["Username", "Password", "School", "Grade", "Contact"];
        if (!validateHeaders(worksheet, requiredHeaders)) {
            return res.status(400).json({
                message: "Invalid Excel format. Required headers missing.",
            });
        }

        const rows = xlsx.utils.sheet_to_json(worksheet);
        const institutionId = req.currentUser?.institutionId as InstEnum;
        const connection = await MongoConnectionManager.getInstance().getConnection();
        const session = await connection.startSession();
        const { User, School } = getModels(connection);

        const results = {
            success: 0,
            failed: 0,
            errors: [] as string[],
        };

        session.startTransaction();
        try {
            // Process each row
            for (const row of rows as {
                Username: string;
                Password: string;
                School?: string;
                Grade?: string;
                Contact?: string;
            }[]) {
                try {
                    // Validate row data
                    if (!row.Username || !row.Password) {
                        // check user with username already exists
                        const existingUser = await User.findOne({ username: row.Username, institutionId }).session(
                            session
                        );
                        if (existingUser) {
                            results.failed++;
                            results.errors.push(`User with username ${row.Username} already exists`);
                            break;
                        }

                        if (row.Password.length < 6) {
                            results.failed++;
                            results.errors.push(`Password for user ${row.Username} must be at least 6 characters long`);
                            break;
                        }

                        if (/\s/.test(row.Username) || /[^a-zA-Z0-9]/.test(row.Username)) {
                            results.failed++;
                            results.errors.push(
                                `Username ${row.Username} must not contain spaces or special characters`
                            );
                            break;
                        }

                        if (row.Grade && !Object.values(Grade).includes(row.Grade as Grade)) {
                            results.failed++;
                            results.errors.push(`Invalid grade ${row.Grade} for user ${row.Username}`);
                            break;
                        }

                        results.failed++;
                        results.errors.push(`Missing required fields for row: ${row.Username || "Unknown user"}`);
                        break;
                    }

                    // Find or create school
                    let schoolId;
                    if (row.School) {
                        const school = await School.findOne({
                            name: row.School,
                        }).session(session);
                        if (school) {
                            schoolId = school._id;
                        } else {
                            const newSchool = new School({
                                name: row.School,
                            });
                            await newSchool.save({ session });
                            schoolId = newSchool._id;
                        }
                    }

                    const roles = [RoleEnum.USER];

                    const authId = await firebaseService.createFirebaseUser(
                        { username: String(row.Username), password: String(row.Password) },
                        institutionId,
                        roles
                    );

                    const user = new User({
                        _id: authId,
                        username: row.Username,
                        roles: roles,
                        status: UserStatusEnum.ACTIVATED,
                        schoolId: schoolId || null,
                        grade: row.Grade || null,
                        addedClaims: true,
                    });

                    await user.save({ session });
                    results.success++;
                } catch (error) {
                    logger.error(error);
                    results.failed++;
                    results.errors.push(`Failed to import ${row.Username || "Unknown user"}: ${error}`);
                }
            }

            if (results.failed > 0) {
                await session.abortTransaction();
                return res.status(400).send(results.errors.join("; "));
            }

            await session.commitTransaction();
            return res.status(200).json(results);
        } finally {
            session.endSession();
        }
    } catch (error) {
        logger.error(error);
        return res.status(500).json({ message: "Server error" });
    }
};

// Export users to Excel file
export const exportUsersToExcel = async (req: Request, res: Response) => {
    try {
        const { schoolId, classGroupId } = req.query as any;
        const institutionId = req.currentUser?.institutionId as InstEnum;
        const connection = await MongoConnectionManager.getInstance().getConnection();
        const { User } = getModels(connection);
        const query: any = {};

        if (schoolId) {
            query.schoolId = new Types.ObjectId(schoolId as string);
        }

        if (classGroupId) {
            query.classGroupId = new Types.ObjectId(classGroupId as string);
        }

        // Get users with populated school and classGroup
        const users = await User.find(query).populate("schoolId").populate("classGroupId");

        // Transform data for Excel
        const data = users.map((user) => ({
            Username: user.username,
            Role: user.roles.join(", "),
            Status: user.status,
            School: user.schoolId ? (user.schoolId as any).name : "",
            "Class Groups":
                user.classGroupId.length > 0 ? (user.classGroupId as any[]).map((cg: any) => cg.name).join(", ") : "",
            Grade: user.grade || "",
        }));

        // Create workbook and worksheet
        const workbook = xlsx.utils.book_new();
        const worksheet = xlsx.utils.json_to_sheet(data);

        xlsx.utils.book_append_sheet(workbook, worksheet, "Users");

        // Generate Excel buffer
        const excelBuffer = xlsx.write(workbook, {
            bookType: "xlsx",
            type: "buffer",
        });

        // Set headers for download
        res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        res.setHeader("Content-Disposition", "attachment; filename=users_export.xlsx");

        // Send the Excel file
        res.send(excelBuffer);
    } catch (error) {
        logger.error(error);
        return res.status(500).json({ message: "Server error" });
    }
};

// Re-export existing functions and add new ones
export const excelService = {
    importUsersFromExcel,
    exportUsersToExcel,
    parseExcel,
    getUserTemplate,
    generateUserExcelFile,
};
