import type { Document } from "mongoose";
import mongoose, { Schema } from "mongoose";
import { Category } from "../enums/category.enum.js";
import { Grade } from "../enums/grade.enum.js";

export interface IExercise extends Document {
    id: string;
    title: string;
    grade: Grade[];
    category: Category;
    content: string; // Traced exercise create/update paths stringify before persistence, so reads should treat this as a JSON string.
    welcomeExercise?: boolean;
    uploadPDFLibrary?: boolean;
    updatedAt: Date;
    createdAt: Date;
    createdBy: string;
    updatedBy: string;
    assignDate?: Date;
}

const ExerciseSchema: Schema = new Schema(
    {
        title: { type: String, required: true, index: true },
        grade: { type: [String], enum: Object.values(Grade), required: true },
        category: { type: String, enum: Object.values(Category), required: true },
        content: { type: Schema.Types.Mixed, required: true },
        welcomeExercise: { type: Boolean, default: false },
        uploadPDFLibrary: { type: Boolean, default: false },

        createdBy: { type: String },
        updatedBy: { type: String },
        assignDate: { type: Date },
    },
    {
        timestamps: true,
        toJSON: {
            virtuals: true,
            transform: function (doc, ret) {
                (ret as any).id = String(ret._id);
                delete (ret as any).__v;
                return ret;
            },
        },
    }
);

ExerciseSchema.index({ title: 1, welcomeExercise: 1, category: 1, grade: 1 });

export default mongoose.model<IExercise>("Exercise", ExerciseSchema, "Exercise");
