/**
 * Validates a comma-separated string against an enum object.
 * Returns true if all values are in the enum, or if value is empty/falsy.
 */
export const validateCommaSeparatedEnum = (value: string | undefined | null, enumObj: any): boolean => {
    if (value === undefined || value === null || value === "") return true;
    const values = value
        .split(",")
        .map((v) => v.trim())
        .filter((v) => v.length > 0);
    if (values.length === 0) return true;
    return values.every((val) => Object.values(enumObj).includes(val));
};

/**
 * Validates a query value as either a comma-separated string or array of strings.
 * Returns true if all values are strings.
 */
export const validateCommaSeparatedOrArray = (value: any): boolean => {
    // Accept empty string, undefined, or null as valid (represents empty selection)
    if (value === undefined || value === null || value === "") return true;

    // Accept comma-separated string (allow single value too)
    if (typeof value === "string") {
        const parts = value
            .split(",")
            .map((p) => p.trim())
            .filter((p) => p.length > 0);
        // if after trimming there are tokens, accept; otherwise it was an empty/whitespace string
        return parts.length > 0;
    }

    // Accept array of strings
    if (Array.isArray(value) && value.every((v) => typeof v === "string")) return true;

    return false;
};
