/**
 * Apply date range filtering to homework queries
 *
 * Date overlap logic:
 * - Homework must start before or on user's end date (if expiryDate provided)
 * - Homework must expire after or on user's start date (if startDate provided)
 *
 * @param startDate - User's start date filter (string or Date)
 * @param expiryDate - User's end date filter (string or Date)
 * @returns Array of date range conditions to be added to $and operator
 */
const buildDateRangeConditions = (startDate?: string | Date, expiryDate?: string | Date): any[] => {
    const conditions: any[] = [];

    if (expiryDate) {
        // Homework must start before or on user's end date
        conditions.push({ startDate: { $lte: expiryDate } });
    }

    if (startDate) {
        // Homework must expire after or on user's start date
        conditions.push({ expiryDate: { $gte: startDate } });
    }

    return conditions;
};

/**
 * Build MongoDB match object for homework aggregation pipeline
 *
 * Applies filters for:
 * - Categories
 * - Grades
 * - User ID (assigned student)
 * - Keyword search (title)
 * - Date range
 * - Subscription logic (demo homework access)
 *
 * @param filter - Filter object with optional filtering criteria
 * @returns MongoDB match object ready for use in aggregation pipeline or find queries
 */
export const buildHomeworkMatchFilter = (filter: {
    categories?: string[];
    grades?: string[];
    userId?: string;
    keyword?: string;
    startDate?: Date | string;
    expiryDate?: Date | string;
    isSubscripted3In1?: boolean;
}): any => {
    const matchObject: any = {};

    // Category filter
    if (filter.categories && filter.categories.length > 0) {
        matchObject.category = { $in: filter.categories };
    }

    // Grade filter
    if (filter.grades && filter.grades.length > 0) {
        matchObject.grade = { $in: filter.grades };
    }

    // Keyword search (title with regex) - use $and to ensure it's combined with user filters
    if (filter.keyword) {
        matchObject.title = { $regex: filter.keyword, $options: "i" };
    }

    // Build conditions for user ID and date range
    const baseConditions: any[] = [];

    if (filter.userId) {
        baseConditions.push({ assignedStudentId: filter.userId });
    }

    // Add date range conditions
    const dateConditions = buildDateRangeConditions(filter.startDate, filter.expiryDate);
    baseConditions.push(...dateConditions);

    // Apply subscription logic based on environment
    if (filter.isSubscripted3In1 === undefined) {
        // Catherine environment or no subscription check: show only assigned homework
        if (baseConditions.length > 0) {
            matchObject.$and = [...(matchObject.$and || []), ...baseConditions];
        }
    } else {
        // Standard environment with subscription logic
        if (filter.isSubscripted3In1) {
            // Subscribed users: only show assigned homework
            if (baseConditions.length > 0) {
                matchObject.$and = [...(matchObject.$and || []), ...baseConditions];
            }
        } else {
            // Non-subscribed users: show assigned homework OR demo homework
            const assignedFilter = baseConditions.length > 0 ? { $and: baseConditions } : {};
            matchObject.$or = [...(matchObject.$or || []), assignedFilter, { isDemoHomework: true }];
        }
    }

    return matchObject;
};
