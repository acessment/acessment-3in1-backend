/**
 * Compares two documents and returns an object containing the differences.
 * Only compares fields that are not in the omitFields list.
 * @param original The original document
 * @param updated The updated document
 * @param omitFields Array of field names to exclude from comparison
 * @returns An object containing the changes, with 'from' and 'to' values for each changed field
 */
export function compareDocuments(
    original: Record<string, any>,
    updated: Record<string, any>,
    omitFields: string[] = []
): Record<string, { from: any; to: any }> {
    const changes: Record<string, { from: any; to: any }> = {};

    // Get all fields from both documents
    const allFields = new Set([...Object.keys(updated), ...Object.keys(original)]);

    for (const key of Array.from(allFields)) {
        // Skip fields that should be omitted
        if (omitFields.includes(key)) continue;

        const originalValue = original[key];
        const updatedValue = updated[key];

        // Skip if both values are undefined or null
        if (originalValue === undefined && updatedValue === undefined) continue;
        if (originalValue === null && updatedValue === null) continue;

        // Compare values using JSON stringification to handle nested objects
        if (JSON.stringify(originalValue) !== JSON.stringify(updatedValue)) {
            changes[key] = {
                from: originalValue,
                to: updatedValue,
            };
        }
    }

    return changes;
}
