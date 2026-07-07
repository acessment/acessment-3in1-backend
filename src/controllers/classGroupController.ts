import type { Request, Response } from "express";
import logger from "../config/logger.js";
import MongoConnectionManager from "../config/MongoConnectionManager.js";
import { getModels } from "../models/modelFactory.js";

export const createClassGroup = async (req: Request, res: Response) => {
    const connection = await MongoConnectionManager.getInstance().getConnection();
    const session = await connection.startSession();
    session.startTransaction();
    try {
        const { name } = req.body;
        const { ClassGroup } = getModels(connection);
        const classGroup = new ClassGroup({ name });
        await classGroup.save({ session });
        await session.commitTransaction();
        res.status(201).json(classGroup);
    } catch (error) {
        await session.abortTransaction();
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    } finally {
        session.endSession();
    }
};

export const getClassGroups = async (req: Request, res: Response) => {
    try {
        const connection = await MongoConnectionManager.getInstance().getConnection();
        const { ClassGroup } = getModels(connection);
        const classGroups = await ClassGroup.find({}, "id name");
        res.json(classGroups);
    } catch (error) {
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

export const getClassGroupById = async (req: Request, res: Response) => {
    try {
        const connection = await MongoConnectionManager.getInstance().getConnection();
        const { ClassGroup } = getModels(connection);
        const classGroup = await ClassGroup.findById(req.params.id);
        if (!classGroup) {
            return res.status(404).json({ message: "ClassGroup not found" });
        }
        res.status(200).json(classGroup);
    } catch (error) {
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

export const updateClassGroup = async (req: Request, res: Response) => {
    const connection = await MongoConnectionManager.getInstance().getConnection();
    const session = await connection.startSession();
    session.startTransaction();
    try {
        const { name } = req.body;
        const { ClassGroup } = getModels(connection);
        const classGroup = await ClassGroup.findByIdAndUpdate(req.params.id, { name }, { new: true, session });
        if (!classGroup) {
            await session.abortTransaction();
            return res.status(404).json({ message: "ClassGroup not found" });
        }
        await session.commitTransaction();
        res.status(200).json(classGroup);
    } catch (error) {
        await session.abortTransaction();
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    } finally {
        session.endSession();
    }
};

export const deleteClassGroup = async (req: Request, res: Response) => {
    const connection = await MongoConnectionManager.getInstance().getConnection();
    const session = await connection.startSession();
    session.startTransaction();
    try {
        const { ClassGroup } = getModels(connection);
        const result = await ClassGroup.findByIdAndDelete(req.params.id, { session });
        if (!result) {
            await session.abortTransaction();
            return res.status(404).json({ message: "ClassGroup not found" });
        }
        await session.commitTransaction();
        res.status(200).json({ message: "ClassGroup deleted successfully" });
    } catch (error) {
        await session.abortTransaction();
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    } finally {
        session.endSession();
    }
};
