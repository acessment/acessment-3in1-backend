import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import mongoose, { Schema, model } from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { AuditActionType } from "../../src/enums/auditActionType.enum";
import { AuditEntityType } from "../../src/enums/auditEntityType.enum";
import AuditPlugin from "../../src/plugins/AuditPlugin";

// Mock the queue service
const mockEnqueue = vi.fn();
vi.mock("../../src/plugins/AuditPlugin/auditQueueService", () => ({
    default: {
        getInstance: vi.fn(() => ({
            enqueue: mockEnqueue,
        })),
    },
}));

describe("AuditPlugin", () => {
    let TestModel: mongoose.Model<any>;
    let mongo: MongoMemoryServer;
    let conn: mongoose.Connection;

    beforeAll(async () => {
        mongo = await MongoMemoryServer.create();
        const mongoUri = mongo.getUri();

        // Close any existing connection
        if (mongoose.connection.readyState !== 0) {
            await mongoose.connection.close();
        }

        // Create fresh connection
        conn = await mongoose.createConnection(mongoUri).asPromise();

        const TestSchema = new Schema(
            {
                name: String,
                value: Number,
                createdBy: String,
                updatedBy: String,
            },
            { timestamps: true }
        );
        TestSchema.plugin(AuditPlugin, {
            entityType: AuditEntityType.SCHOOL,
            identifierField: ["name"],
            omitFields: ["updatedAt", "createdAt", "__v"],
        });
        TestModel = conn.model("TestModel", TestSchema);
    });

    afterAll(async () => {
        await conn.db?.dropDatabase();
        await conn.close();
        await mongo.stop();
    });

    beforeEach(async () => {
        vi.clearAllMocks();
        vi.resetAllMocks();
        await TestModel.deleteMany({});
    });

    it("should audit create", async () => {
        const doc = new TestModel({ name: "Test", value: 1 });
        doc._currentUser = { userId: "u1", institutionId: "i1" };
        await doc.save();

        expect(mockEnqueue).toHaveBeenCalledWith(
            "i1",
            AuditEntityType.SCHOOL,
            "u1",
            AuditActionType.CREATE,
            expect.stringContaining("Test"),
            expect.any(String)
        );
    });

    it("should audit update", async () => {
        const doc = new TestModel({ name: "Test", value: 1 });
        doc._currentUser = { userId: "u1", institutionId: "i1" };
        await doc.save();

        mockEnqueue.mockClear(); // Clear the create call

        doc.value = 2;
        doc._currentUser = { userId: "u2", institutionId: "i1" };
        await doc.save();

        expect(mockEnqueue).toHaveBeenCalledWith(
            "i1",
            AuditEntityType.SCHOOL,
            "u2",
            AuditActionType.UPDATE,
            expect.stringContaining("value"),
            expect.any(String)
        );
    });

    it("should capture only changes in update action", async () => {
        const doc = new TestModel({ name: "DetailedTest", value: 100, createdBy: "admin" });
        doc._currentUser = { userId: "u1", institutionId: "i1" };
        await doc.save();

        mockEnqueue.mockClear();

        // Update multiple fields
        doc.value = 200;
        doc.updatedBy = "user2";
        doc._currentUser = { userId: "u2", institutionId: "i1" };
        await doc.save();

        expect(mockEnqueue).toHaveBeenCalledTimes(1);

        // Get the actual call arguments
        const lastCall = mockEnqueue.mock.calls[0];
        const actionMessage = lastCall[4]; // The action message is the 5th argument

        // Should contain the changes in readable format
        expect(actionMessage).toContain("updated value to 200");
        expect(actionMessage).toContain('updated updatedBy to "user2"');

        // Should NOT contain unchanged fields like 'name' or 'createdBy'
        expect(actionMessage).not.toContain("DetailedTest");
        expect(actionMessage).not.toContain("admin");
    });

    it("should audit delete", async () => {
        const doc = new TestModel({ name: "Test", value: 1 });
        doc._currentUser = { userId: "u1", institutionId: "i1" };
        await doc.save();

        mockEnqueue.mockClear(); // Clear the create call

        doc._currentUser = { userId: "u3", institutionId: "i1" };
        await doc.deleteOne();

        expect(mockEnqueue).toHaveBeenCalledWith(
            "i1",
            AuditEntityType.SCHOOL,
            "u3",
            AuditActionType.DELETE,
            expect.stringContaining("Test"),
            expect.any(String)
        );
    });

    it("should audit update via findOneAndUpdate", async () => {
        const doc = new TestModel({ name: "Test", value: 1 });
        doc._currentUser = { userId: "u1", institutionId: "i1" };
        await doc.save();

        mockEnqueue.mockClear(); // Clear the create call

        await TestModel.findOneAndUpdate({ _id: doc._id }, { $set: { value: 3 } }, { new: true }).set("_currentUser", {
            userId: "u4",
            institutionId: "i1",
        });

        expect(mockEnqueue).toHaveBeenCalledWith(
            "i1",
            AuditEntityType.SCHOOL,
            "u4",
            AuditActionType.UPDATE,
            expect.stringContaining("value"),
            expect.any(String)
        );
    });

    it("should audit deleteMany", async () => {
        // Create test documents
        await TestModel.create([
            { name: "A", value: 1 },
            { name: "B", value: 2 },
        ]);

        mockEnqueue.mockClear(); // Clear the create calls

        // Perform delete operation
        await TestModel.deleteMany({ value: { $gte: 1 } }).set("_currentUser", {
            userId: "u5",
            institutionId: "i1",
        });

        // Should be called twice, once for each deleted document
        expect(mockEnqueue).toHaveBeenCalledTimes(2);
        expect(mockEnqueue).toHaveBeenCalledWith(
            "i1",
            AuditEntityType.SCHOOL,
            "u5",
            AuditActionType.DELETE,
            expect.stringContaining("A"),
            expect.any(String)
        );
        expect(mockEnqueue).toHaveBeenCalledWith(
            "i1",
            AuditEntityType.SCHOOL,
            "u5",
            AuditActionType.DELETE,
            expect.stringContaining("B"),
            expect.any(String)
        );
    });

    it("should audit insertMany", async () => {
        mockEnqueue.mockClear();

        // Use the auditInsertMany static method
        const docs = [
            { name: "BulkInsert1", value: 10 },
            { name: "BulkInsert2", value: 20 },
        ];

        const insertedDocs = await TestModel.insertMany(docs);

        // Call audit manually for insertMany since Mongoose doesn't have hooks for this
        await (TestModel as any).auditInsertMany(insertedDocs, {
            userId: "u6",
            institutionId: "i1",
        });

        // Should be called twice, once for each inserted document
        expect(mockEnqueue).toHaveBeenCalledTimes(2);
        expect(mockEnqueue).toHaveBeenCalledWith(
            "i1",
            AuditEntityType.SCHOOL,
            "u6",
            AuditActionType.CREATE,
            expect.stringContaining("BulkInsert1"),
            expect.any(String)
        );
        expect(mockEnqueue).toHaveBeenCalledWith(
            "i1",
            AuditEntityType.SCHOOL,
            "u6",
            AuditActionType.CREATE,
            expect.stringContaining("BulkInsert2"),
            expect.any(String)
        );
    });
});
