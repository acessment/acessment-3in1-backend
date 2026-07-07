import type { AuditActionType } from "../../enums/auditActionType.enum.js";
import type { AuditEntityType } from "../../enums/auditEntityType.enum.js";
import logger from "../../config/logger.js";
import writeAuditByInstitution from "../../utils/writeAuditByInstitution.js";

interface AuditQueueItem {
    institutionId: string;
    entityType: AuditEntityType;
    actionBy: string;
    actionType: AuditActionType;
    action: string;
    refId?: string;
    timestamp: Date;
    retries?: number;
}

class AuditQueueService {
    private static instance: AuditQueueService;
    private queue: AuditQueueItem[] = [];
    private processing = false;
    private batchSize = 10;
    private processInterval = 1000; // 1 second
    private maxRetries = 3;
    private intervalId?: NodeJS.Timeout;

    private constructor() {
        this.startProcessing();
    }

    public static getInstance(): AuditQueueService {
        if (!AuditQueueService.instance) {
            AuditQueueService.instance = new AuditQueueService();
        }
        return AuditQueueService.instance;
    }

    /**
     * Add an audit item to the queue for asynchronous processing
     */
    public enqueue(
        institutionId: string,
        entityType: AuditEntityType,
        actionBy: string,
        actionType: AuditActionType,
        action: string,
        refId?: string
    ): void {
        const item: AuditQueueItem = {
            institutionId,
            entityType,
            actionBy,
            actionType,
            action,
            refId,
            timestamp: new Date(),
            retries: 0,
        };

        this.queue.push(item);
        logger.debug(`Audit item queued. Queue size: ${this.queue.length}`);
    }

    /**
     * Start the background processing of audit queue
     */
    private startProcessing(): void {
        if (this.intervalId) {
            clearInterval(this.intervalId);
        }

        this.intervalId = setInterval(async () => {
            if (!this.processing && this.queue.length > 0) {
                await this.processQueue();
            }
        }, this.processInterval);

        logger.info("Audit queue processing started");
    }

    /**
     * Process items from the queue in batches
     */
    private async processQueue(): Promise<void> {
        if (this.processing || this.queue.length === 0) {
            return;
        }

        this.processing = true;

        try {
            const batch = this.queue.splice(0, this.batchSize);
            logger.debug(`Processing audit batch of ${batch.length} items`);

            // Process items in parallel for better performance
            const promises = batch.map((item) => this.processItem(item));
            const results = await Promise.allSettled(promises);

            // Handle failed items
            const failedItems: AuditQueueItem[] = [];
            results.forEach((result, index) => {
                if (result.status === "rejected") {
                    const item = batch[index];
                    item.retries = (item.retries || 0) + 1;

                    if (item.retries < this.maxRetries) {
                        failedItems.push(item);
                        logger.warn(
                            `Audit item failed, will retry. Attempt ${item.retries}/${this.maxRetries} ${{
                                institutionId: item.institutionId,
                                entityType: item.entityType,
                                error: result.reason,
                            }}`
                        );
                    } else {
                        logger.error(
                            `Audit item failed after ${this.maxRetries} retries, discarding ${{
                                institutionId: item.institutionId,
                                entityType: item.entityType,
                                actionType: item.actionType,
                                error: result.reason,
                            }}`
                        );
                    }
                }
            });

            // Re-queue failed items that haven't exceeded max retries
            if (failedItems.length > 0) {
                this.queue.unshift(...failedItems);
            }

            const successCount = results.filter((r) => r.status === "fulfilled").length;
            const failureCount = results.filter((r) => r.status === "rejected").length;

            if (successCount > 0) {
                logger.debug(`Successfully processed ${successCount} audit items`);
            }
            if (failureCount > 0) {
                logger.warn(`Failed to process ${failureCount} audit items`);
            }
        } catch (error) {
            logger.error(error);
        } finally {
            this.processing = false;
        }
    }

    /**
     * Process a single audit item
     */
    private async processItem(item: AuditQueueItem): Promise<void> {
        // Lazy load to avoid circular dependency
        await writeAuditByInstitution(item.entityType, item.actionBy, item.actionType, item.action, item.refId);
    }

    /**
     * Get current queue statistics
     */
    public getStats(): { queueSize: number; processing: boolean } {
        return {
            queueSize: this.queue.length,
            processing: this.processing,
        };
    }

    /**
     * Gracefully shutdown the queue processor
     */
    public async shutdown(): Promise<void> {
        if (this.intervalId) {
            clearInterval(this.intervalId);
        }

        // Process remaining items before shutdown
        if (this.queue.length > 0) {
            logger.info(`Processing remaining ${this.queue.length} audit items before shutdown`);
            await this.processQueue();
        }

        logger.info("Audit queue service shut down");
    }

    /**
     * Flush all pending items (process immediately)
     */
    public async flush(): Promise<void> {
        while (this.queue.length > 0 && !this.processing) {
            await this.processQueue();
        }
    }
}

export default AuditQueueService;
