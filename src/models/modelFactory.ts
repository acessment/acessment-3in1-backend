import type { Connection, Model } from "mongoose";
import type { IUser } from "./User.js";
import UserModel from "./User.js";
import type { ISchool } from "./School.js";
import SchoolModel from "./School.js";
import type { IClassGroup } from "./ClassGroup.js";
import ClassGroupModel from "./ClassGroup.js";
import type { IExercise } from "./Exercise.js";
import ExerciseModel from "./Exercise.js";
import type { IHomework } from "./Homework.js";
import HomeworkModel from "./Homework.js";
import type { ICompanySetting } from "./CompanySetting.js";
import CompanySettingModel from "./CompanySetting.js";
import type { IAuditTrail } from "./AuditTrail.js";
import AuditTrailModel from "./AuditTrail.js";
import GenerateRecord from "./GenerateRecord.js";

export interface Models {
    User: Model<IUser>;
    School: Model<ISchool>;
    ClassGroup: Model<IClassGroup>;
    Exercise: Model<IExercise>;
    Homework: Model<IHomework>;
    CompanySetting: Model<ICompanySetting>;
    AuditTrail: Model<IAuditTrail>;
    GenerateRecord: Model<any>;
}

export const getModels = (connection: Connection): Models => {
    return {
        User: connection.models.User || connection.model<IUser>("User", UserModel.schema, "User"),
        School: connection.models.School || connection.model<ISchool>("School", SchoolModel.schema, "School"),
        ClassGroup:
            connection.models.ClassGroup ||
            connection.model<IClassGroup>("ClassGroup", ClassGroupModel.schema, "ClassGroup"),
        Exercise:
            connection.models.Exercise || connection.model<IExercise>("Exercise", ExerciseModel.schema, "Exercise"),
        Homework:
            connection.models.Homework || connection.model<IHomework>("Homework", HomeworkModel.schema, "Homework"),
        CompanySetting:
            connection.models.CompanySetting ||
            connection.model<ICompanySetting>("CompanySetting", CompanySettingModel.schema, "CompanySetting"),
        AuditTrail:
            connection.models.AuditTrail ||
            connection.model<IAuditTrail>("AuditTrail", AuditTrailModel.schema, "AuditTrail"),
        GenerateRecord:
            connection.models.GenerateRecord ||
            connection.model("GenerateRecord", GenerateRecord.schema, "GenerateRecord"),
    };
};

// Add other models here as needed, always reusing existing connection.models first
