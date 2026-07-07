import type { AuditActionType } from "../enums/auditActionType.enum.js";
import type { AuditEntityType } from "../enums/auditEntityType.enum.js";
import { getModels } from "../models/modelFactory.js";
import MongoConnectionManager from "../config/MongoConnectionManager.js";

/**
 * Write an audit trail entry for a specific tenant (institution).
 *
 * Resolves the tenant-scoped Mongo connection via MongoConnectionManager and persists
 * the audit record using the connection-bound AuditTrail model.
 *
 * @param entityType - The audited entity category (see IAuditTrail["entityType"]).
 * @param actionBy - The identifier of the user who performed the action.
 * @param actionType - The type of action performed ("CREATE" | "UPDATE" | "DELETE").
 * @param action - A human-readable description of the action performed.
 * @param refId - Optional reference identifier for the affected domain object.
 * @returns Promise that resolves when the audit entry has been saved.
 * @throws If obtaining the tenant connection or saving the audit entry fails.
 *
 * @example
 * await writeAuditByInstitution(
 *   "Acessment",
 *   "Account",
 *   currentUser.id,
 *   "UPDATE",
 *   `User ${currentUser.username} updated profile`,
 *   targetUserId
 * );
 *
 * @public
 * @async
 */
const writeAuditByInstitution = async (
    entityType: AuditEntityType,
    actionBy: string,
    actionType: AuditActionType,
    action: string,
    refId?: string
) => {
    const connection = await MongoConnectionManager.getInstance().getConnection();
    const { AuditTrail } = getModels(connection);

    const audit = new AuditTrail({
        refId,
        entityType,
        actionBy,
        actionType,
        action,
    });
    await audit.save();
};

export default writeAuditByInstitution;
