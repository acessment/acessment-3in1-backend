import admin from "firebase-admin";
import type { Request } from "express";
import config from "../config/config.js";
import logger from "../config/logger.js";
import type { InstEnum } from "../enums/inst.enum.js";
import type { RoleEnum } from "../enums/role.enum.js";

const getFirebaseConfig = () => {
    //decode base 64
    const decodedCredential = Buffer.from(config.firebaseCredential, "base64").toString("utf-8");
    return JSON.parse(decodedCredential);
};

const initializeFirebase = () => {
    try {
        const firebaseConfig = getFirebaseConfig();
        admin.initializeApp({
            credential: admin.credential.cert(firebaseConfig),
        });

        logger.info(`Firebase initialized successfully for ${config.nodeEnv} environment`);
    } catch (error) {
        logger.error(error);
        throw error;
    }
};

export interface FirebaseUserCreateRequest {
    username: string;
    password: string;
}

// Create a new Firebase user
export const createFirebaseUser = async (
    userReq: FirebaseUserCreateRequest,
    institutionId: InstEnum,
    roles: RoleEnum[]
): Promise<string> => {
    try {
        const request = {
            displayName: userReq.username,
            password: userReq.password,
            email: `${userReq.username}@${institutionId.toString().toLowerCase()}.com`,
            emailVerified: true,
        };

        const userRecord = await admin.auth().createUser(request);

        // Set custom claims for institutionId and role
        await setFirebaseUserClaims(userRecord.uid, institutionId, roles);

        return userRecord.uid;
    } catch (error) {
        logger.error(error);
        throw error;
    }
};

// Set custom claims for a Firebase user
export const setFirebaseUserClaims = async (uid: string, institutionId: InstEnum, roles: RoleEnum[]): Promise<void> => {
    try {
        const claims = {
            institutionId: institutionId,
            roles: roles.map((role) => role.toString()),
            addedClaims: true,
        };

        await admin.auth().setCustomUserClaims(uid, claims);
    } catch (error) {
        logger.error(error);
        throw error;
    }
};

export const createFirebaseSessionCookie = async (idToken: string): Promise<string> => {
    try {
        const expiresIn = config.sessionAge; // Use session age from config

        const sessionCookie = await admin.auth().createSessionCookie(idToken, {
            expiresIn,
        });

        return sessionCookie;
    } catch (error) {
        logger.error(error);
        throw error;
    }
};

// Middleware to validate Firebase token
export const validateFirebaseToken = async (req: Request) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        throw new Error("No token provided");
    }

    const token = authHeader.substring(7); // Remove "Bearer " prefix

    await admin.auth().verifyIdToken(token);
};

// Get a Firebase user by UID
export const getFirebaseUser = async (uid: string) => {
    try {
        return await admin.auth().getUser(uid);
    } catch (error) {
        logger.error(error);
        throw error;
    }
};

// Update a Firebase user
export const updateFirebaseUser = async (uid: string, updateData: any) => {
    try {
        return await admin.auth().updateUser(uid, updateData);
    } catch (error) {
        logger.error(error);
        throw error;
    }
};

// Delete a Firebase user
export const deleteFirebaseUser = async (uid: string) => {
    try {
        await admin.auth().deleteUser(uid);
    } catch (error) {
        logger.error(`userid: ${error}`);
    }
};

// Update a Firebase user password (admin-initiated)
export const adminUpdateUserPassword = async (uid: string, newPassword: string) => {
    try {
        await admin.auth().updateUser(uid, { password: newPassword });
    } catch (error) {
        logger.error(error);
        throw error;
    }
};

// clear firebase session cookie
export const clearFirebaseSessionCookie = async (sessionCookie: string) => {
    try {
        const decodedClaims = await admin.auth().verifySessionCookie(sessionCookie);
        await admin.auth().revokeRefreshTokens(decodedClaims.sub);
    } catch (error) {
        logger.error(error);
        throw error;
    }
};

export const validateFirebaseSessionCookie = async (sessionCookie: string) => {
    try {
        const decodedClaims = await admin.auth().verifySessionCookie(sessionCookie, true);
        return decodedClaims;
    } catch (error) {
        logger.error(error);
        throw error;
    }
};

// Create a Firebase custom token for the given uid. Client can exchange this for an ID token
// by calling `signInWithCustomToken` in the Firebase client SDK.
export const createFirebaseCustomToken = async (
    uid: string,
    additionalClaims?: Record<string, unknown>
): Promise<string> => {
    try {
        const token = await admin.auth().createCustomToken(uid, additionalClaims);
        return token;
    } catch (error) {
        logger.error(error);
        throw error;
    }
};

export const firebaseService = {
    initializeFirebase,
    createFirebaseUser,
    setFirebaseUserClaims,
    validateFirebaseToken,
    getFirebaseUser,
    updateFirebaseUser,
    deleteFirebaseUser,
    adminUpdateUserPassword,
    createFirebaseSessionCookie,
    clearFirebaseSessionCookie,
    createFirebaseCustomToken,
    validateFirebaseSessionCookie,
};
