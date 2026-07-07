import { describe, it, expect } from "vitest";
import { formatChanges } from "../../../../src/plugins/AuditPlugin/utils/formatChanges";

describe("formatChanges", () => {
    describe("Basic formatting", () => {
        it("should format single field change", () => {
            const changes = {
                name: { from: "John", to: "Jane" },
            };

            const result = formatChanges(changes);

            expect(result).toBe('updated name to "Jane"');
        });

        it("should format multiple field changes", () => {
            const changes = {
                name: { from: "John", to: "Jane" },
                age: { from: 25, to: 30 },
            };

            const result = formatChanges(changes);

            expect(result).toBe('updated name to "Jane" \n updated age to 30');
        });

        it("should handle empty changes object", () => {
            const changes = {};

            const result = formatChanges(changes);

            expect(result).toBe("");
        });
    });

    describe("Value formatting", () => {
        it("should format string values with quotes", () => {
            const changes = {
                title: { from: "Old Title", to: "New Title" },
            };

            const result = formatChanges(changes);

            expect(result).toBe('updated title to "New Title"');
        });

        it("should format number values without quotes", () => {
            const changes = {
                count: { from: 5, to: 10 },
            };

            const result = formatChanges(changes);

            expect(result).toBe("updated count to 10");
        });

        it("should format boolean values", () => {
            const changes = {
                isActive: { from: false, to: true },
            };

            const result = formatChanges(changes);

            expect(result).toBe("updated isActive to true");
        });

        it("should format null values", () => {
            const changes = {
                description: { from: "Some text", to: null },
            };

            const result = formatChanges(changes);

            expect(result).toBe("updated description to null");
        });

        it("should format undefined values", () => {
            const changes = {
                optionalField: { from: "value", to: undefined },
            };

            const result = formatChanges(changes);

            expect(result).toBe("updated optionalField to undefined");
        });
    });

    describe("Complex data types", () => {
        it("should format simple objects", () => {
            const changes = {
                config: {
                    from: { theme: "dark" },
                    to: { theme: "light", language: "en" },
                },
            };

            const result = formatChanges(changes);

            expect(result).toBe('updated config to {"theme":"light","language":"en"}');
        });

        it("should format arrays", () => {
            const changes = {
                tags: {
                    from: ["old"],
                    to: ["new", "updated"],
                },
            };

            const result = formatChanges(changes);

            expect(result).toBe('updated tags to ["new","updated"]');
        });

        it("should truncate very long objects", () => {
            const longObject = {
                verylongfieldname1: "very long value that exceeds the limit",
                verylongfieldname2: "another very long value that also exceeds",
                verylongfieldname3: "yet another long value",
            };

            const changes = {
                data: { from: {}, to: longObject },
            };

            const result = formatChanges(changes);

            expect(result).toContain("updated data to");
            expect(result).toMatch(/\.\.\./); // Should contain truncation
            expect(result.length).toBeLessThan(150); // Should be truncated
        });
    });

    describe("Real-world scenarios", () => {
        it("should format homework document changes", () => {
            const changes = {
                title: { from: "Math Homework 1", to: "Updated Math Homework 1" },
                dueDate: { from: "2024-01-15", to: "2024-01-20" },
                isPublished: { from: false, to: true },
                pointsTotal: { from: 100, to: 150 },
            };

            const result = formatChanges(changes);

            expect(result).toBe(
                'updated title to "Updated Math Homework 1" \n ' +
                    'updated dueDate to "2024-01-20" \n ' +
                    "updated isPublished to true \n " +
                    "updated pointsTotal to 150"
            );
        });

        it("should format user profile changes", () => {
            const changes = {
                email: { from: "old@example.com", to: "new@example.com" },
                profile: {
                    from: { name: "John", age: 25 },
                    to: { name: "John", age: 26, city: "NYC" },
                },
            };

            const result = formatChanges(changes);

            expect(result).toBe(
                'updated email to "new@example.com" \n ' + 'updated profile to {"name":"John","age":26,"city":"NYC"}'
            );
        });

        it("should format settings changes", () => {
            const changes = {
                theme: { from: "dark", to: "light" },
                notifications: { from: true, to: false },
                language: { from: undefined, to: "en" },
            };

            const result = formatChanges(changes);

            expect(result).toBe(
                'updated theme to "light" \n ' + "updated notifications to false \n " + 'updated language to "en"'
            );
        });
    });
});
