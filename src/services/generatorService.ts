import axios from "axios";
import type { Request } from "express";
import logger from "../config/logger.js";
import config from "../config/config.js";

// JSON Encryption utilities
export const encryptJson = (data: any): string => {
    // Double base64 encode the JSON string
    const json = JSON.stringify(data);
    const base64Once = Buffer.from(json).toString("base64");
    return Buffer.from(base64Once).toString("base64");
};

export const decryptJson = (encryptedData: string): any => {
    try {
        // Decode the string 2 times (double base64 decode)
        const decodedOnce = Buffer.from(encryptedData, "base64").toString("utf-8");
        const decodedTwice = Buffer.from(decodedOnce, "base64").toString("utf-8");
        return JSON.parse(decodedTwice);
    } catch (error) {
        logger.error(error);
        throw new Error("Failed to decrypt data");
    }
};

// API communication function
export const sendRequest = async (url: string, method: string, body: any, req: Request): Promise<any> => {
    try {
        // Load from centralized config
        const generatorHost = config.generatorHost;

        console.log("request body", body);

        // Build request headers
        const headers: Record<string, string> = {
            "Content-Type": "application/json",
        };

        // Make the HTTP request
        const response = await axios({
            method,
            url: `${generatorHost}${url}`,
            data: method !== "GET" ? body : undefined,
            headers,
        });

        logger.info(`Response status code: ${response.status}`);

        // Track axios call count for token consumption
        // Initialize token count if not exists
        if (!(req as any).tokenCount) {
            (req as any).tokenCount = 0;
        }
        // Increment token count for each successful axios call
        (req as any).tokenCount += 1;

        return response.data;
    } catch (error) {
        logger.error(error);
        throw new Error(`Error while generating exercise: ${(error as Error).message}`);
    }
};

export const sendWindmillRequest = async (prompt: string) => {
    try {
        const body = {
            prompt,
        };

        const endpoint = `https://acessment-windmill-minimal.fly.dev/api/w/acessment/jobs/run_wait_result/f/u/hello/warm_flow_fork`;

        const response = await axios({
            method: "POST",
            url: endpoint,
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${process.env.WINDMILL_API_KEY}`,
            },
            data: body,
        });

        logger.info(`Windmill response status: ${response.status}`);
        return response.data;
    } catch (error) {
        logger.error(error);
        throw new Error(`Error while calling Windmill: ${(error as Error).message}`);
    }
};
