import type { Schema, Document, Model } from "mongoose";
import AuditQueueService from "./auditQueueService.js";
import logger from "../../config/logger.js";
import { handleCreateQueue, handleUpdateQueue, handleDeleteQueue } from "./queues/handlers.js";
import { compareDocuments } from "./utils/compareDocuments.js";
import type { AuditUser, AuditContext, OptionType } from "./types.js";

interface DocumentWithConstructor extends Document {
    constructor: {
        modelName: string;
        model<T>(name: string): Model<T>;
    };
}

export function AuditPlugin(schema: Schema, options?: OptionType) {
    const auditQueue = AuditQueueService.getInstance();

    //save
    schema.pre(
        "save",
        { document: true, query: false },
        async function (this: DocumentWithConstructor & { _currentUser?: AuditUser; _originalDoc?: any }, next) {
            try {
                const currentUser = this._currentUser;
                if (currentUser && !this.isNew) {
                    // Store the original state before modifications
                    const Model = this.constructor.model(this.constructor.modelName);
                    const originalDoc = await Model.findById(this._id).lean();
                    logger.debug(`orginal doc ${originalDoc}`);
                    if (originalDoc) {
                        // Store on the document itself since $locals might not persist
                        this._originalDoc = originalDoc;
                    }
                }
                next();
            } catch (error) {
                next(error as Error);
            }
        }
    );

    // @ts-ignore
    schema.post("save", function (this: Document & { _currentUser?: AuditUser; _originalDoc?: any }, doc) {
        try {
            if (!this._currentUser?.userId || !this._currentUser?.institutionId || !options?.entityType) {
                return;
            }

            // For updates, _originalDoc will be set in pre-save
            const original = this._originalDoc;

            logger.debug(`original doc in post save ${original}`);
            const currentDoc = this.toObject();

            // Check if this is actually an update
            if (!this.isNew && original) {
                const changes = compareDocuments(original, currentDoc, options.omitFields || []);
                if (Object.keys(changes).length > 0) {
                    handleUpdateQueue(this._currentUser, doc, options, auditQueue, original);
                }
            } else {
                handleCreateQueue(this._currentUser, doc, options, auditQueue);
            }
        } catch (error) {
            logger.error("Post-save audit error");
        }
    });
    // deleteOne
    schema.pre("findOneAndDelete", function (this: { get: Function; _auditContext?: AuditContext }, next) {
        const currentUser = this.get("_currentUser") as AuditUser | undefined;

        if (currentUser) {
            // Store reference for post-delete audit
            this._auditContext = { currentUser, operation: "DELETE" };
        }
        next();
    });

    schema.post("findOneAndDelete", function (this: { _auditContext?: AuditContext }, doc) {
        const auditContext = this._auditContext;

        if (auditContext?.currentUser && doc && options?.entityType) {
            handleDeleteQueue(auditContext.currentUser, doc, options, auditQueue);
        }
    });

    // updateOne
    schema.pre(
        "findOneAndUpdate",
        async function (
            this: {
                model: Model<any>;
                getQuery: () => any;
                get: (key: string) => any;
                _conditions: any;
                _auditContext?: AuditContext;
            },
            next
        ) {
            try {
                const currentUser = this.get("_currentUser") as AuditUser | undefined;

                if (currentUser) {
                    // For findOneAndUpdate, we need to fetch the original document using the query conditions
                    const originalDoc = await this.model.findOne(this._conditions).lean();

                    if (originalDoc) {
                        // Store in _auditContext since this is a query operation
                        this._auditContext = {
                            currentUser,
                            operation: "UPDATE",
                            original: originalDoc,
                        };
                    }
                }
                next();
            } catch (error) {
                logger.error(`Error in pre findOneAndUpdate:", ${error}`);
            }
        }
    );

    schema.post("findOneAndUpdate", function (this: { _auditContext?: AuditContext }, doc) {
        try {
            if (!this._auditContext?.currentUser || !doc || !options?.entityType) {
                return;
            }

            const original = this._auditContext.original;
            const currentDoc = doc.toObject();

            const changes = compareDocuments(original || {}, currentDoc, options.omitFields || []);
            if (Object.keys(changes).length > 0) {
                handleUpdateQueue(this._auditContext.currentUser, doc, options, auditQueue, original);
            }
        } catch (error) {
            logger.error(error);
        }
    });

    // deleteOne document method
    schema.pre(
        "deleteOne",
        { document: true, query: false },
        function (this: Document & { _currentUser?: AuditUser; _auditContext?: AuditContext }, next) {
            if (this._currentUser) {
                this._auditContext = { currentUser: this._currentUser, operation: "DELETE" };
            }
            next();
        }
    );

    schema.post(
        "deleteOne",
        { document: true, query: false },
        function (this: Document & { _auditContext?: AuditContext }) {
            const auditContext = this._auditContext;

            if (auditContext?.currentUser && options?.entityType) {
                handleDeleteQueue(auditContext.currentUser, this, options, auditQueue);
            }
        }
    );

    schema.pre(
        "deleteMany",
        async function (
            this: { get: Function; model: Model<any>; getQuery: Function; _auditContext?: AuditContext },
            next
        ) {
            const currentUser = this.get("_currentUser") as AuditUser | undefined;
            if (currentUser) {
                // Fetch the documents that will be deleted
                const docsToDelete = await this.model.find(this.getQuery()).lean();
                this._auditContext = { currentUser, operation: "DELETE_MANY", docsToDelete };
            }
            next();
        }
    );

    schema.post("deleteMany", function (this: { _auditContext?: AuditContext }, result) {
        const auditContext = this._auditContext;

        if (
            auditContext &&
            auditContext.operation === "DELETE_MANY" &&
            options?.entityType &&
            auditContext.docsToDelete
        ) {
            for (const doc of auditContext.docsToDelete) {
                handleDeleteQueue(auditContext.currentUser, doc, options, auditQueue);
            }
        }
    });

    // insertMany - use static method hooks
    schema.static("auditInsertMany", async function (docs: any[], currentUser: AuditUser) {
        if (currentUser && docs && options?.entityType && Array.isArray(docs)) {
            for (const doc of docs) {
                handleCreateQueue(currentUser, doc, options, auditQueue);
            }
        }
    });
}

export default AuditPlugin;
