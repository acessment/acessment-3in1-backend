import { describe, it, expect } from "vitest";
import { compareDocuments } from "../../../../src/plugins/AuditPlugin/utils/compareDocuments";

describe("compareDocuments", () => {
    describe("Basic field comparisons", () => {
        it("should detect changes in string fields", () => {
            const original = { name: "John", age: 25 };
            const updated = { name: "Jane", age: 25 };

            const result = compareDocuments(original, updated);

            expect(result).toEqual({
                name: {
                    from: "John",
                    to: "Jane",
                },
            });
        });

        it("should detect changes in number fields", () => {
            const original = { name: "John", age: 25 };
            const updated = { name: "John", age: 30 };

            const result = compareDocuments(original, updated);

            expect(result).toEqual({
                age: {
                    from: 25,
                    to: 30,
                },
            });
        });

        it("should detect changes in boolean fields", () => {
            const original = { name: "John", isActive: true };
            const updated = { name: "John", isActive: false };

            const result = compareDocuments(original, updated);

            expect(result).toEqual({
                isActive: {
                    from: true,
                    to: false,
                },
            });
        });

        it("should detect multiple field changes", () => {
            const original = { name: "John", age: 25, city: "NYC" };
            const updated = { name: "Jane", age: 30, city: "NYC" };

            const result = compareDocuments(original, updated);

            expect(result).toEqual({
                name: {
                    from: "John",
                    to: "Jane",
                },
                age: {
                    from: 25,
                    to: 30,
                },
            });
        });

        it("should return empty object when documents are identical", () => {
            const original = { name: "John", age: 25 };
            const updated = { name: "John", age: 25 };

            const result = compareDocuments(original, updated);

            expect(result).toEqual({});
        });
    });

    describe("Field additions and deletions", () => {
        it("should detect new fields added to updated document", () => {
            const original = { name: "John" };
            const updated = { name: "John", age: 25 };

            const result = compareDocuments(original, updated);

            expect(result).toEqual({
                age: {
                    from: undefined,
                    to: 25,
                },
            });
        });

        it("should detect fields removed from updated document", () => {
            const original = { name: "John", age: 25 };
            const updated = { name: "John" };

            const result = compareDocuments(original, updated);

            expect(result).toEqual({
                age: {
                    from: 25,
                    to: undefined,
                },
            });
        });

        it("should handle fields changing from/to null", () => {
            const original = { name: "John", email: null };
            const updated = { name: "John", email: "john@example.com" };

            const result = compareDocuments(original, updated);

            expect(result).toEqual({
                email: {
                    from: null,
                    to: "john@example.com",
                },
            });
        });

        it("should handle fields changing to null", () => {
            const original = { name: "John", email: "john@example.com" };
            const updated = { name: "John", email: null };

            const result = compareDocuments(original, updated);

            expect(result).toEqual({
                email: {
                    from: "john@example.com",
                    to: null,
                },
            });
        });
    });

    describe("omitFields functionality", () => {
        it("should ignore fields specified in omitFields array", () => {
            const original = { name: "John", age: 25, updatedAt: new Date("2023-01-01") };
            const updated = { name: "Jane", age: 30, updatedAt: new Date("2023-01-02") };

            const result = compareDocuments(original, updated, ["updatedAt"]);

            expect(result).toEqual({
                name: {
                    from: "John",
                    to: "Jane",
                },
                age: {
                    from: 25,
                    to: 30,
                },
            });
        });

        it("should ignore multiple fields in omitFields array", () => {
            const original = {
                name: "John",
                age: 25,
                updatedAt: new Date("2023-01-01"),
                __v: 1,
                _id: "123",
            };
            const updated = {
                name: "Jane",
                age: 30,
                updatedAt: new Date("2023-01-02"),
                __v: 2,
                _id: "456",
            };

            const result = compareDocuments(original, updated, ["updatedAt", "__v", "_id"]);

            expect(result).toEqual({
                name: {
                    from: "John",
                    to: "Jane",
                },
                age: {
                    from: 25,
                    to: 30,
                },
            });
        });

        it("should return empty object when only omitted fields change", () => {
            const original = { name: "John", updatedAt: new Date("2023-01-01") };
            const updated = { name: "John", updatedAt: new Date("2023-01-02") };

            const result = compareDocuments(original, updated, ["updatedAt"]);

            expect(result).toEqual({});
        });

        it("should work with empty omitFields array", () => {
            const original = { name: "John", age: 25 };
            const updated = { name: "Jane", age: 25 };

            const result = compareDocuments(original, updated, []);

            expect(result).toEqual({
                name: {
                    from: "John",
                    to: "Jane",
                },
            });
        });
    });

    describe("Complex data types", () => {
        it("should detect changes in nested objects", () => {
            const original = {
                name: "John",
                address: { street: "123 Main St", city: "NYC" },
            };
            const updated = {
                name: "John",
                address: { street: "456 Oak Ave", city: "NYC" },
            };

            const result = compareDocuments(original, updated);

            expect(result).toEqual({
                address: {
                    from: { street: "123 Main St", city: "NYC" },
                    to: { street: "456 Oak Ave", city: "NYC" },
                },
            });
        });

        it("should detect changes in arrays", () => {
            const original = { name: "John", hobbies: ["reading", "gaming"] };
            const updated = { name: "John", hobbies: ["reading", "swimming"] };

            const result = compareDocuments(original, updated);

            expect(result).toEqual({
                hobbies: {
                    from: ["reading", "gaming"],
                    to: ["reading", "swimming"],
                },
            });
        });

        it("should detect array length changes", () => {
            const original = { name: "John", hobbies: ["reading"] };
            const updated = { name: "John", hobbies: ["reading", "swimming"] };

            const result = compareDocuments(original, updated);

            expect(result).toEqual({
                hobbies: {
                    from: ["reading"],
                    to: ["reading", "swimming"],
                },
            });
        });

        it("should handle Date objects", () => {
            const date1 = new Date("2023-01-01");
            const date2 = new Date("2023-01-02");

            const original = { name: "John", createdAt: date1 };
            const updated = { name: "John", createdAt: date2 };

            const result = compareDocuments(original, updated);

            expect(result).toEqual({
                createdAt: {
                    from: date1,
                    to: date2,
                },
            });
        });

        it("should handle nested arrays with objects", () => {
            const original = {
                name: "John",
                contacts: [{ type: "email", value: "john@old.com" }],
            };
            const updated = {
                name: "John",
                contacts: [{ type: "email", value: "john@new.com" }],
            };

            const result = compareDocuments(original, updated);

            expect(result).toEqual({
                contacts: {
                    from: [{ type: "email", value: "john@old.com" }],
                    to: [{ type: "email", value: "john@new.com" }],
                },
            });
        });
    });

    describe("Edge cases", () => {
        it("should handle empty objects", () => {
            const original = {};
            const updated = {};

            const result = compareDocuments(original, updated);

            expect(result).toEqual({});
        });

        it("should handle one empty object", () => {
            const original = {};
            const updated = { name: "John" };

            const result = compareDocuments(original, updated);

            expect(result).toEqual({
                name: {
                    from: undefined,
                    to: "John",
                },
            });
        });

        it("should handle both undefined and null values correctly", () => {
            const original = { a: undefined, b: null, c: "value" };
            const updated = { a: null, b: undefined, c: "value" };

            const result = compareDocuments(original, updated);

            expect(result).toEqual({
                a: {
                    from: undefined,
                    to: null,
                },
                b: {
                    from: null,
                    to: undefined,
                },
            });
        });

        it("should ignore undefined-to-undefined and null-to-null changes", () => {
            const original = { a: undefined, b: null, c: "same" };
            const updated = { a: undefined, b: null, c: "same" };

            const result = compareDocuments(original, updated);

            expect(result).toEqual({});
        });

        it("should handle numeric edge cases", () => {
            const original = {
                zero: 0,
                negativeZero: -0,
                infinity: Infinity,
                nan: Number.NaN,
            };
            const updated = {
                zero: 1,
                negativeZero: 0,
                infinity: -Infinity,
                nan: Number.NaN,
            };

            const result = compareDocuments(original, updated);

            // Note: JSON.stringify limitations with special numeric values
            expect(result.zero).toEqual({ from: 0, to: 1 });
            expect(result.negativeZero).toBeUndefined(); // -0 and +0 are equal in JSON
            expect(result.infinity).toBeUndefined(); // Infinity and -Infinity both stringify to null
            // NaN stringifies to null, so NaN -> NaN should not be detected as change
            expect(result.nan).toBeUndefined();
        });

        it("should handle string edge cases", () => {
            const original = {
                empty: "",
                whitespace: "   ",
                special: "Hello\nWorld\t!",
            };
            const updated = {
                empty: " ",
                whitespace: "",
                special: "Hello World!",
            };

            const result = compareDocuments(original, updated);

            expect(result).toEqual({
                empty: {
                    from: "",
                    to: " ",
                },
                whitespace: {
                    from: "   ",
                    to: "",
                },
                special: {
                    from: "Hello\nWorld\t!",
                    to: "Hello World!",
                },
            });
        });

        it("should handle circular references safely", () => {
            const original: any = { name: "John" };
            original.self = original;

            const updated: any = { name: "Jane" };
            updated.self = updated;

            // This should not throw an error due to JSON.stringify handling
            expect(() => {
                compareDocuments(original, updated);
            }).toThrow(); // JSON.stringify should throw on circular references
        });
    });

    describe("Real-world scenarios", () => {
        it("should handle typical MongoDB document comparison", () => {
            const original = {
                _id: "507f1f77bcf86cd799439011",
                name: "John Doe",
                email: "john@example.com",
                age: 25,
                address: {
                    street: "123 Main St",
                    city: "New York",
                    zipCode: "10001",
                },
                hobbies: ["reading", "gaming"],
                isActive: true,
                createdAt: new Date("2023-01-01"),
                updatedAt: new Date("2023-01-01"),
                __v: 1,
            };

            const updated = {
                _id: "507f1f77bcf86cd799439011",
                name: "John Smith",
                email: "john.smith@example.com",
                age: 26,
                address: {
                    street: "123 Main St",
                    city: "New York",
                    zipCode: "10002",
                },
                hobbies: ["reading", "swimming"],
                isActive: true,
                createdAt: new Date("2023-01-01"),
                updatedAt: new Date("2023-06-01"),
                __v: 2,
            };

            const result = compareDocuments(original, updated, ["_id", "createdAt", "updatedAt", "__v"]);

            expect(result).toEqual({
                name: {
                    from: "John Doe",
                    to: "John Smith",
                },
                email: {
                    from: "john@example.com",
                    to: "john.smith@example.com",
                },
                age: {
                    from: 25,
                    to: 26,
                },
                address: {
                    from: {
                        street: "123 Main St",
                        city: "New York",
                        zipCode: "10001",
                    },
                    to: {
                        street: "123 Main St",
                        city: "New York",
                        zipCode: "10002",
                    },
                },
                hobbies: {
                    from: ["reading", "gaming"],
                    to: ["reading", "swimming"],
                },
            });
        });

        it("should handle homework document changes", () => {
            const original = {
                title: "Math Exercise 1",
                assignedStudentId: "student123",
                category: "MATH",
                grade: "GRADE_5",
                submittedDate: null,
                score: null,
                maxScore: 100,
            };

            const updated = {
                title: "Math Exercise 1",
                assignedStudentId: "student123",
                category: "MATH",
                grade: "GRADE_5",
                submittedDate: new Date("2023-06-01"),
                score: 85,
                maxScore: 100,
            };

            const result = compareDocuments(original, updated);

            expect(result).toEqual({
                submittedDate: {
                    from: null,
                    to: new Date("2023-06-01"),
                },
                score: {
                    from: null,
                    to: 85,
                },
            });
        });
    });
});
