import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { findUserSummariesByFilters } from "../../src/repository/AccountSummaryViewRepository";
import { getModels } from "../../src/models/modelFactory";
import { Category } from "../../src/enums/category.enum";

describe("AccountSummaryViewRepository.findUserSummariesByFilters", () => {
    let mongo: MongoMemoryServer;
    let conn: mongoose.Connection;

    beforeAll(async () => {
        mongo = await MongoMemoryServer.create();
        conn = await mongoose.createConnection(mongo.getUri()).asPromise();
        // Compile models for this connection
        getModels(conn);
    });

    afterAll(async () => {
        await conn.close();
        await mongo.stop();
    });

    beforeEach(async () => {
        await conn.db?.dropDatabase();
    });

    it("findUserSummariesByFilters filters and computes homework stats", async () => {
        const { User, School, ClassGroup, Homework } = getModels(conn);

        const school = await new School({ name: "S1" } as any).save();
        const cg = await new ClassGroup({ name: "C1" } as any).save();

        const currentUserId = "admin1";
        await new User({ _id: currentUserId, username: "admin", roles: ["ADMIN"], status: "ACTIVATED" } as any).save();

        const u1 = "u1";
        const u2 = "u2";
        await new User({
            _id: u1,
            username: "alice",
            roles: ["USER"],
            grade: "P1",
            status: "ACTIVATED",
            schoolId: school._id,
            classGroupId: [cg._id],
            contact: "a",
        } as any).save();
        await new User({
            _id: u2,
            username: "bob",
            roles: ["USER"],
            grade: "P2",
            status: "ACTIVATED",
            schoolId: school._id,
            classGroupId: [cg._id],
        } as any).save();

        // Only submitted homeworks should be counted
        await new Homework({
            title: "HW1",
            assignedStudentId: u1,
            submittedDate: new Date(),
            expiryDate: new Date(),
            score: 8,
            exerciseId: "e1",
            maxScore: 10,
            category: Category.COMBINED,
        } as any).save();
        await new Homework({
            title: "HW2",
            assignedStudentId: u1,
            submittedDate: new Date(),
            exerciseId: "e2",
            expiryDate: new Date(),
            score: 7,
            maxScore: 10,
            category: Category.COMBINED,
        } as any).save();
        await new Homework({
            title: "HW3",
            assignedStudentId: u2,
            exerciseId: "e1",
            submittedDate: new Date(),
            expiryDate: new Date(),
            category: Category.COMBINED,
            score: 5,
            maxScore: 10,
        } as any).save();

        const filter: any = {
            status: "ACTIVATED",
            grades: ["P1", "P2"],
            classGroups: [cg._id], // ObjectId required by pipeline
            schools: [school._id], // ObjectId required by pipeline
            keyword: "ali", // match alice only
        };
        const page = { page: 1, limit: 10 };

        const result = await findUserSummariesByFilters(conn, filter, currentUserId, page);
        expect(result.content.length).toBe(1);
        const row: any = result.content[0];
        expect(row.username).toBe("alice");
        expect(row.submit_homework).toBe(2);
        expect(row.percentage_score).toBe(75); // (8+7)/(10+10)=0.75 -> 75
        expect(result.totalElements).toBe(1);
    });
});
