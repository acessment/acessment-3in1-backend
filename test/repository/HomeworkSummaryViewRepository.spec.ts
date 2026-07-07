import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { getModels } from "../../src/models/modelFactory";
import { findHomeworkSummariesByFilters } from "../../src/repository/HomeworkSummaryViewRepository";
import { UserStatusEnum } from "../../src/enums/userStatus.enum";
import { Category } from "../../src/enums/category.enum";

function dUTC(y: number, m: number, d: number) {
    // m is 1-based in calls; Date.UTC expects 0-based month
    return new Date(Date.UTC(y, m - 1, d, 0, 0, 0));
}

describe("HomeworkSummaryViewRepository - date overlap filter", () => {
    let mongo: MongoMemoryServer;
    let conn: mongoose.Connection;

    beforeAll(async () => {
        mongo = await MongoMemoryServer.create();
        conn = await mongoose.createConnection(mongo.getUri()).asPromise();
        // compile models for this connection
        getModels(conn);
    });

    afterAll(async () => {
        await conn?.close();
        await mongo?.stop();
    });

    beforeEach(async () => {
        await conn.db?.dropDatabase();
    });

    it("returns homeworks whose [startDate, expiryDate] overlaps the picked range", async () => {
        const { Homework, User } = getModels(conn);

        // Seed a student (to populate username in projection)
        await new User({
            _id: "stu1",
            username: "student1",
            roles: ["USER"],
            status: UserStatusEnum.ACTIVATED,
        } as any).save();

        // Picked range: 16-09 ~ 17-09 (inclusive)
        const userStart = dUTC(2025, 9, 16);
        const userEnd = dUTC(2025, 9, 17);

        const common: any = {
            assignedStudentId: "stu1",
            category: Category.COMBINED,
            grade: ["P1"],
            score: 0,
            maxScore: 100,
            exerciseId: "ex1",
        };

        // hw1: 15-09 ~ 16-09 ✓ (end == userStart)
        await new Homework({
            title: "hw1",
            startDate: dUTC(2025, 9, 15),
            expiryDate: dUTC(2025, 9, 16),
            ...common,
        }).save();

        // hw2: 01-09 ~ 05-09 × (end < userStart)
        await new Homework({
            title: "hw2",
            startDate: dUTC(2025, 9, 1),
            expiryDate: dUTC(2025, 9, 5),
            ...common,
        }).save();

        // hw3: 01-09 ~ 20-09 ✓ (spans over the whole picked window)
        await new Homework({
            title: "hw3",
            startDate: dUTC(2025, 9, 1),
            expiryDate: dUTC(2025, 9, 20),
            ...common,
        }).save();

        // hw4: 17-09 ~ 17-09 ✓ (single-day overlap)
        await new Homework({
            title: "hw4",
            startDate: dUTC(2025, 9, 17),
            expiryDate: dUTC(2025, 9, 17),
            ...common,
        }).save();

        // hw5: 20-09 ~ 25-09 × (start > userEnd)
        await new Homework({
            title: "hw5",
            startDate: dUTC(2025, 9, 20),
            expiryDate: dUTC(2025, 9, 25),
            ...common,
        }).save();

        const result = await findHomeworkSummariesByFilters(
            conn,
            {
                startDate: userStart,
                expiryDate: userEnd,
                userId: "stu1",
            } as any,
            { page: 1, limit: 50 }
        );

        const titles = (result.content as any[]).map((d) => d.title).sort();
        expect(titles).toEqual(["hw1", "hw3", "hw4"].sort());
        expect(result.totalElements).toBe(3);
        expect(result.numberOfElements).toBe(3);
        expect(result.totalPages).toBe(1);
        expect(result.empty).toBe(false);
    });
});
