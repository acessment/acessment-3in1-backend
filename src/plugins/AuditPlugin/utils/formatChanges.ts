/**
 * Formats document changes into a readable string format
 * @param changes Object containing field changes with 'from' and 'to' values
 * @returns Formatted string describing the changes
 */
export function formatChanges(changes: Record<string, { from: any; to: any }>): string {
    const changeDescriptions: string[] = [];

    for (const [fieldName, change] of Object.entries(changes)) {
        // Format the value for display (handle complex objects)
        const formatValue = (value: any): string => {
            if (value === null) return "null";
            if (value === undefined) return "undefined";
            if (typeof value === "string") return `"${value}"`;
            if (typeof value === "object") {
                // For objects and arrays, use JSON representation but keep it concise
                const jsonStr = JSON.stringify(value);
                // Truncate very long objects for readability
                return jsonStr.length > 100 ? `${jsonStr.substring(0, 97)}...` : jsonStr;
            }
            return String(value);
        };

        const toValue = formatValue(change.to);

        changeDescriptions.push(`updated ${fieldName} to ${toValue}`);
    }

    return changeDescriptions.join(" \n ");
}
