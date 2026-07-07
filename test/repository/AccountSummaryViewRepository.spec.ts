import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import {
    getAggregatedUserProfile,
    findUserSummariesByFilters,
} from "../../src/repository/AccountSummaryViewRepository";
import { getModels } from "../../src/models/modelFactory";
import { Category } from "../../src/enums/category.enum";

describe("AccountSummaryViewRepository", () => {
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

    it("getAggregatedUserProfile returns user with school and class groups", async () => {
        const { User, School, ClassGroup } = getModels(conn);

        const school = await new School({ name: "S1" } as any).save();
        const cg = await new ClassGroup({ name: "C1" } as any).save();

        const userId = "u1";
        await new User({
            _id: userId,
            username: "alice",
            roles: ["USER"],
            grade: "P1",
            contact: "123",
            status: "ACTIVATED",
            schoolId: school._id,
            classGroupId: [cg._id],
        } as any).save();

        const result = await getAggregatedUserProfile(conn, userId);
        expect(result).toBeTruthy();
        expect(result._id).toBe(userId);
        expect(result.school?.name).toBe("S1");
        expect(result.classGroups?.[0]?.name).toBe("C1");
    });

    

    it("supports pagination and excludes ADMIN and current user", async () => {
        const { User } = getModels(conn);

        // Seed many users
        const adminId = "adminX";
        await new User({ _id: adminId, username: "adminX", roles: ["ADMIN"], status: "ACTIVATED" } as any).save();
        const currentUserId = "me";
        await new User({ _id: currentUserId, username: "me", roles: ["USER"], status: "ACTIVATED" } as any).save();

        const toCreate = 25;
        for (let i = 0; i < toCreate; i++) {
            await new User({
                _id: `u_${i}`,
                username: `user_${i}`,
                roles: ["USER"],
                status: "ACTIVATED",
            } as any).save();
        }

        const page1 = await findUserSummariesByFilters(conn, {} as any, currentUserId, { page: 1, limit: 10 });
        expect(page1.content.length).toBe(10);
        expect(page1.totalElements).toBe(25); // excludes ADMIN and current user
        expect(page1.pageable.pageNumber).toBe(0);
        expect(page1.totalPages).toBe(3);

        const page3 = await findUserSummariesByFilters(conn, {} as any, currentUserId, { page: 3, limit: 10 });
        expect(page3.content.length).toBe(5);
        expect(page3.pageable.pageNumber).toBe(2);
        expect(page3.last).toBe(true);
    });
});
