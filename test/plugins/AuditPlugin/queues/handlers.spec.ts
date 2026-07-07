import { describe, it, expect, vi, beforeEach } from "vitest";
import { handleUpdateQueue } from "../../../../src/plugins/AuditPlugin/queues/handlers";
import { AuditActionType } from "../../../../src/enums/auditActionType.enum";
import { AuditEntityType } from "../../../../src/enums/auditEntityType.enum";

// Mock the AuditQueueService
vi.mock("../../../../src/plugins/AuditPlugin/auditQueueService");
vi.mock("../../../../src/config/logger", () => ({
    default: {
        error: vi.fn(),
    },
}));

describe("handleUpdateQueue with new formatting", () => {
    let mockQueue: any;
    let mockEnqueue: any;

    beforeEach(() => {
        mockEnqueue = vi.fn();
        mockQueue = {
            enqueue: mockEnqueue,
        };

        // Clear all mocks
        vi.clearAllMocks();
    });

    it("should format audit message with readable change descriptions", () => {
        const currentUser = {
            institutionId: "inst-123",
            userId: "user-456",
        };

        const originalData = {
            title: "Math Homework 1",
            dueDate: "2024-01-15",
            isPublished: false,
            pointsTotal: 100,
        };

        const updatedDoc = {
            _id: "doc-789",
            title: "Updated Math Homework 1",
            dueDate: "2024-01-20",
            isPublished: true,
            pointsTotal: 150,
            toObject: () => ({
                _id: "doc-789",
                title: "Updated Math Homework 1",
                dueDate: "2024-01-20",
                isPublished: true,
                pointsTotal: 150,
            }),
        };

        const opts = {
            entityType: AuditEntityType.HOMEWORK,
            omitFields: ["_id"],
            identifierField: ["title"],
        };

        handleUpdateQueue(currentUser, updatedDoc, opts, mockQueue, originalData);

        expect(mockEnqueue).toHaveBeenCalledWith(
            "inst-123",
            AuditEntityType.HOMEWORK,
            "user-456",
            AuditActionType.UPDATE,
            'Homework updated: \n updated title to "Updated Math Homework 1" \n updated dueDate to "2024-01-20" \n updated isPublished to true \n updated pointsTotal to 150',
            "doc-789"
        );
    });

    it("should handle simple field updates", () => {
        const currentUser = {
            institutionId: "inst-123",
            userId: "user-456",
        };

        const originalData = {
            name: "John Doe",
            email: "john@example.com",
        };

        const updatedDoc = {
            _id: "user-123",
            name: "John Smith",
            email: "john@example.com",
            toObject: () => ({
                _id: "user-123",
                name: "John Smith",
                email: "john@example.com",
            }),
        };

        const opts = {
            entityType: AuditEntityType.USER,
            omitFields: ["_id"],
            identifierField: ["email"],
        };

        handleUpdateQueue(currentUser, updatedDoc, opts, mockQueue, originalData);

        expect(mockEnqueue).toHaveBeenCalledWith(
            "inst-123",
            AuditEntityType.USER,
            "user-456",
            AuditActionType.UPDATE,
            'USER updated: \n updated name to "John Smith"',
            "user-123"
        );
    });

    it("should not enqueue audit when no changes detected", () => {
        const currentUser = {
            institutionId: "inst-123",
            userId: "user-456",
        };

        const originalData = {
            title: "Same Title",
            status: "active",
        };

        const updatedDoc = {
            _id: "doc-789",
            title: "Same Title",
            status: "active",
            toObject: () => ({
                _id: "doc-789",
                title: "Same Title",
                status: "active",
            }),
        };

        const opts = {
            entityType: AuditEntityType.HOMEWORK,
            omitFields: ["_id"],
            identifierField: ["title"],
        };

        handleUpdateQueue(currentUser, updatedDoc, opts, mockQueue, originalData);

        expect(mockEnqueue).not.toHaveBeenCalled();
    });
});
