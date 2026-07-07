import type mongoose from "mongoose";
import logger from "../config/logger.js";
import type { Grade } from "../enums/grade.enum.js";
import { getModels } from "../models/modelFactory.js";

/**
 * Assign welcome homework to a new user (utility function)
 */
export async function assignWelcomeHomework(
    connection: mongoose.Connection,
    grade: string,
    userId: string,
    session: mongoose.ClientSession
) {
    try {
        const { Exercise, Homework } = getModels(connection);
        // Find all welcome exercises for the institution and grade
        const welcomeExercises = await Exercise.find({
            welcomeExercise: true,
            grade: { $in: [grade as Grade] },
        }).session(session);

        if (!welcomeExercises || welcomeExercises.length === 0) {
            logger.warn(`No welcome exercise found  grade ${grade}`);
            return;
        }
        //use insertMany for better performance
        const homeworkList = welcomeExercises.map((exercise) => ({
            title: exercise.title,
            grade: exercise.grade,
            category: exercise.category,
            content: exercise.content,
            exerciseId: exercise.id,
            assignedStudentId: userId,
            startDate: new Date(),
            expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 1 month from now
            submittedDate: null,
        }));
        await Homework.insertMany(homeworkList, { session });
    } catch (error: any) {
        logger.error(error);
        throw error;
    }
}
