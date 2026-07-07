import { S3Client, GetObjectCommand, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import config from "../config/config.js";
import logger from "../config/logger.js";
import type { InstEnum } from "../enums/inst.enum.js";

// Configure AWS SDK with credentials from centralized config
const s3Client = new S3Client({
    credentials: {
        accessKeyId: config.awsS3AccessKeyId,
        secretAccessKey: config.awsSecreteKey,
    },
    region: config.awsS3Region,
});

/**
 * Get a file from S3
 * @param key - S3 file key
 * @returns The file as a buffer
 */
export const getFile = async (key: string, institutionId: InstEnum): Promise<Buffer | null> => {
    try {
        const command = new GetObjectCommand({
            Bucket: config.bucketName,
            Key: key,
        });

        const response = await s3Client.send(command);
        if (!response.Body) {
            return null;
        }
        return Buffer.from(await response.Body.transformToByteArray());
    } catch (error) {
        logger.error(error);
        return null;
    }
};

/**
 * Get a presigned URL for a file in S3
 * @param key - S3 file key
 * @param expiresIn - Time in seconds until URL expires (default: 3600)
 * @returns Presigned URL
 */
export const getFileUrl = async (key: string, institutionId: InstEnum, expiresIn: number = 3600): Promise<string> => {
    try {
        const command = new GetObjectCommand({
            Bucket: config.bucketName,
            Key: key,
        });

        const url = await getSignedUrl(s3Client, command, { expiresIn });
        return url;
    } catch (error) {
        logger.error(error);
        throw error;
    }
};

/**
 * Upload a file to S3
 * @param key - S3 file key
 * @param body - File content
 * @param contentType - File MIME type
 * @returns Success status
 */
export const uploadFile = async (
    key: string,
    body: Buffer,
    contentType: string,
    institutionId: InstEnum
): Promise<boolean> => {
    try {
        const command = new PutObjectCommand({
            Bucket: config.bucketName,
            Key: key,
            Body: body,
            ContentType: contentType,
        });

        await s3Client.send(command);
        return true;
    } catch (error) {
        logger.error(error);
        return false;
    }
};

/**
 * Delete a file from S3
 * @param key - S3 file key
 * @returns Success status
 */
export const deleteFile = async (key: string, institutionId: InstEnum): Promise<boolean> => {
    try {
        const command = new DeleteObjectCommand({
            Bucket: config.bucketName,
            Key: key,
        });

        await s3Client.send(command);
        return true;
    } catch (error) {
        logger.error(error);
        return false;
    }
};

/**
 * Upload a base64 encoded file to S3
 * @param base64Data - Base64 encoded data (without data URI prefix)
 * @param key - S3 file key
 * @returns Success status
 */
export const uploadBase64 = async (base64Data: string, key: string, institutionId: InstEnum): Promise<boolean> => {
    try {
        // Convert base64 to buffer
        const buffer = Buffer.from(base64Data, "base64");

        // Determine content type based on file extension
        let contentType = "application/octet-stream";
        if (key.endsWith(".png")) {
            contentType = "image/png";
        } else if (key.endsWith(".jpg") || key.endsWith(".jpeg")) {
            contentType = "image/jpeg";
        } else if (key.endsWith(".mp3")) {
            contentType = "audio/mpeg";
        } else if (key.endsWith(".pdf")) {
            contentType = "application/pdf";
        }

        // Upload to S3
        return await uploadFile(key, buffer, contentType, institutionId);
    } catch (error) {
        logger.error(error);
        return false;
    }
};

export const s3Service = {
    getFile,
    getFileUrl,
    uploadFile,
    deleteFile,
    uploadBase64,
};
