import { AuditActionType } from "../../../enums/auditActionType.enum.js";
import type AuditQueueService from "../auditQueueService.js";
import logger from "../../../config/logger.js";
import type { AuditUser, OptionType } from "../types.js";
import { compareDocuments, formatChanges } from "../utils/index.js";

const getIdentifierData = (doc: any, identifierFields: string[]): Record<string, any> => {
    const data: Record<string, any> = {};
    for (const field of identifierFields) {
        data[field] = doc[field];
    }
    return data;
};

export function handleCreateQueue(currentUser: AuditUser, doc: any, opts: OptionType, queue: AuditQueueService) {
    try {
        // get only the identifier fields
        const createdData = getIdentifierData(doc, opts.identifierField);

        queue.enqueue(
            currentUser.institutionId,
            opts.entityType,
            currentUser.userId,
            AuditActionType.CREATE,
            `Created ${opts.entityType}: \n ${JSON.stringify(createdData)}`,
            doc._id ? String(doc._id) : undefined
        );
    } catch (error) {
        logger.error(error);
    }
}

export function handleUpdateQueue(
    currentUser: AuditUser,
    doc: any,
    opts: OptionType,
    queue: AuditQueueService,
    originalData?: any
) {
    try {
        // Get the original data from the passed parameter or from context
        originalData = originalData || {};
        if (!originalData && doc._auditContext?.original) {
            originalData = doc._auditContext.original;
        }

        const updatedData = doc.toObject ? doc.toObject() : doc;
        const changes = compareDocuments(originalData, updatedData, opts.omitFields);

        const updatedDataIdentifiers = getIdentifierData(updatedData, opts.identifierField);
        if (Object.keys(changes).length > 0) {
            const formattedChanges = formatChanges(changes);
            queue.enqueue(
                currentUser.institutionId,
                opts.entityType,
                currentUser.userId,
                AuditActionType.UPDATE,
                `${opts.entityType} ${JSON.stringify(updatedDataIdentifiers)} \n Updated: \n ${formattedChanges}`,
                doc._id ? String(doc._id) : undefined
            );
        }
    } catch (error) {
        logger.error(error);
    }
}

export function handleDeleteQueue(currentUser: AuditUser, doc: any, opts: OptionType, queue: AuditQueueService) {
    try {
        // get only the identifier fields
        const deletedData = getIdentifierData(doc, opts.identifierField);

        queue.enqueue(
            currentUser.institutionId,
            opts.entityType,
            currentUser.userId,
            AuditActionType.DELETE,
            `Deleted ${opts.entityType}: \n ${JSON.stringify(deletedData)}`,
            doc._id ? String(doc._id) : undefined
        );
    } catch (error) {
        logger.error(error);
    }
}
