import type { Document } from "mongoose";
import type { AuditEntityType } from "../../enums/auditEntityType.enum.js";

export interface AuditUser {
    userId: string;
    institutionId: string;
}

export interface AuditContext {
    currentUser: AuditUser;
    operation: string;
    original?: any;
    docsToDelete?: any[];
}

export interface AuditDocument extends Document {
    _currentUser?: AuditUser;
    _originalDoc?: any;
    $locals: {
        _original?: any;
    };
}

export interface OptionType {
    entityType: AuditEntityType;
    identifierField: string[];
    omitFields?: string[];
    useQueue?: boolean;
}
