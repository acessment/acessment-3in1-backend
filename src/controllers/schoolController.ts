import type { Request, Response } from "express";
import logger from "../config/logger.js";
import type { InstEnum } from "../enums/inst.enum.js";
import MongoConnectionManager from "../config/MongoConnectionManager.js";
import { getModels } from "../models/modelFactory.js";

export const createSchool = async (req: Request, res: Response) => {
    const connection = await MongoConnectionManager.getInstance().getConnection();
    const session = await connection.startSession();
    session.startTransaction();
    try {
        const { name } = req.body;
        const { School } = getModels(connection);
        const school = new School({ name });
        school._currentUser = req.currentUser; // Attach currentUser
        await school.save({ session });
        await session.commitTransaction();
        res.status(201).json(school);
    } catch (error) {
        await session.abortTransaction();
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    } finally {
        session.endSession();
    }
};

export const getSchools = async (req: Request, res: Response) => {
    try {
        const connection = await MongoConnectionManager.getInstance().getConnection();
        const { School } = getModels(connection);
        const schools = await School.find({}, "id name");
        res.status(200).json(schools);
    } catch (error) {
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

export const getSchoolById = async (req: Request, res: Response) => {
    try {
        const connection = await MongoConnectionManager.getInstance().getConnection();
        const { School } = getModels(connection);
        const school = await School.findById(req.params.id);
        if (!school) {
            return res.status(404).json({ message: "School not found" });
        }
        res.status(200).json(school);
    } catch (error) {
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

export const updateSchool = async (req: Request, res: Response) => {
    const connection = await MongoConnectionManager.getInstance().getConnection();
    const session = await connection.startSession();
    session.startTransaction();
    try {
        const { name } = req.body;
        const { School } = getModels(connection);
        const school = await School.findByIdAndUpdate(req.params.id, { name }, { new: true, session });
        if (!school) {
            await session.abortTransaction();
            return res.status(404).json({ message: "School not found" });
        }
        await session.commitTransaction();
        res.status(200).json(school);
    } catch (error) {
        await session.abortTransaction();
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    } finally {
        session.endSession();
    }
};

export const deleteSchool = async (req: Request, res: Response) => {
    const connection = await MongoConnectionManager.getInstance().getConnection();
    const session = await connection.startSession();
    session.startTransaction();
    try {
        const { School } = getModels(connection);
        const result = await School.findByIdAndDelete(req.params.id, { session });
        if (!result) {
            await session.abortTransaction();
            return res.status(404).json({ message: "School not found" });
        }
        await session.commitTransaction();
        res.status(200).json({ message: "School deleted successfully" });
    } catch (error) {
        await session.abortTransaction();
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    } finally {
        session.endSession();
    }
};
