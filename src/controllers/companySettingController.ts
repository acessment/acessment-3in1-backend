import type { Request, Response } from "express";
import logger from "../config/logger.js";
import type { InstEnum } from "../enums/inst.enum.js";
import MongoConnectionManager from "../config/MongoConnectionManager.js";
import { getModels } from "../models/modelFactory.js";

export const createCompanySetting = async (req: Request, res: Response) => {
    const institutionId = req.currentUser?.institutionId as InstEnum;
    const connection = await MongoConnectionManager.getInstance().getConnection();
    const session = await connection.startSession();
    session.startTransaction();
    try {
        const { description, footerText, iconBase64 } = req.body;
        const { CompanySetting } = getModels(connection);
        const companySetting = new CompanySetting({
            description,
            footerText,
            iconBase64,
        } as any);
        await companySetting.save({ session });
        await session.commitTransaction();
        res.status(201).json(companySetting);
    } catch (error) {
        await session.abortTransaction();
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    } finally {
        session.endSession();
    }
};

export const getCompanySettings = async (req: Request, res: Response) => {
    try {
        const institutionId = req.currentUser?.institutionId as InstEnum;
        const connection = await MongoConnectionManager.getInstance().getConnection();
        const { CompanySetting } = getModels(connection);
        const companySetting = await CompanySetting.findOne();
        if (!companySetting) {
            return res.status(404).json({ message: "CompanySetting not found" });
        }
        res.status(200).json(companySetting);
    } catch (error) {
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

export const updateCompanySetting = async (req: Request, res: Response) => {
    const institutionId = req.params.institutionId as InstEnum;
    const connection = await MongoConnectionManager.getInstance().getConnection();
    const session = await connection.startSession();
    session.startTransaction();
    try {
        const { description, footerText, iconBase64 } = req.body;
        const { CompanySetting } = getModels(connection);
        const companySetting = await CompanySetting.findOneAndUpdate({ description, footerText, iconBase64 } as any, {
            new: true,
            session,
        });
        if (!companySetting) {
            await session.abortTransaction();
            return res.status(404).json({ message: "CompanySetting not found" });
        }
        await session.commitTransaction();
        res.status(200).json(companySetting);
    } catch (error) {
        await session.abortTransaction();
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    } finally {
        session.endSession();
    }
};

export const deleteCompanySetting = async (req: Request, res: Response) => {
    const institutionId = req.params.institutionId as InstEnum;
    const connection = await MongoConnectionManager.getInstance().getConnection();
    const session = await connection.startSession();
    session.startTransaction();
    try {
        const { CompanySetting } = getModels(connection);
        const deleted = await CompanySetting.findOneAndDelete({ institutionId }, { session });
        if (!deleted) {
            await session.abortTransaction();
            return res.status(404).json({ message: "CompanySetting not found" });
        }
        await session.commitTransaction();
        res.status(200).json({
            message: "CompanySetting deleted successfully",
        });
    } catch (error) {
        await session.abortTransaction();
        logger.error(error);
        res.status(500).json({ message: "Server error" });
    } finally {
        session.endSession();
    }
};
