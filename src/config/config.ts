import dotenv from "dotenv";
import Joi from "joi";

// Load environment variables from .env file if it exists
dotenv.config();

/**
 * Environment type definition
 */
export type NodeEnv = "development" | "production" | "test" | "uat";

/**
 * Application configuration interface
 */
interface Config {
    // Server
    port: number;
    nodeEnv: NodeEnv;

    // Database
    mongodbUri: string;
    mongodbDatabase: string;

    // AWS S3
    awsS3AccessKeyId: string;
    awsSecreteKey: string;
    awsS3Region: string;

    // Firebase Admin
    firebaseCredential: string;
    sessionAge: number;
    sessionDomain: string;

    clientDomain: string;
    bucketName: string;

    // Generator
    generatorHost: string;

    EXERCISE_THUMBNAIL_BASE_PATH: string;
    EXERCISE_AUDIO_BASE_PATH: string;
    maxFreeToken: number;
    threeInOnePlanId: string;
    plusPlanId: string;
    premiumPlanId: string;
    enableWelcomeExercise?: boolean;
    isCatherineEnv?: boolean;
}

// Joi schema for environment variables
const envSchema = Joi.object({
    NODE_ENV: Joi.string().required().valid("development", "production", "test", "uat").default("development"),
    PORT: Joi.number().default(8080),
    MONGODB_URI: Joi.string().required(),
    AWS_ACCESS_KEY_ID: Joi.string().required(),
    AWS_SECRET_ACCESS_KEY: Joi.string().required(),
    BUCKET_NAME: Joi.string().required(),
    AWS_REGION: Joi.string().default("us-east-1"),
    FIREBASE_CREDENTIAL: Joi.string().required(),
    SESSION_DOMAIN: Joi.string().required(),
    CLIENT_DOMAIN: Joi.string().default("http://localhost:3000"),
    MONGO_DATABASE: Joi.string().required(),
    THREE_IN_ONE_PLAN_ID: Joi.string().required(),
    PLUS_PLAN_ID: Joi.string().required(),
    PREMIUM_PLAN_ID: Joi.string().required(),
}).unknown();

const { error, value: envVars } = envSchema.validate(process.env);
if (error) {
    throw new Error(`Config validation error: ${error.message}`);
}

/**
 * Configuration object with all application settings
 */
const config: Config = {
    // Server config
    port: envVars.PORT,
    nodeEnv: envVars.NODE_ENV,

    mongodbUri: envVars.MONGODB_URI,
    bucketName: envVars.BUCKET_NAME,

    awsS3AccessKeyId: envVars.AWS_ACCESS_KEY_ID,
    awsSecreteKey: envVars.AWS_SECRET_ACCESS_KEY,
    awsS3Region: "us-west-2",

    // Firebase Admin config
    firebaseCredential: envVars.FIREBASE_CREDENTIAL,

    clientDomain: envVars.CLIENT_DOMAIN,

    mongodbDatabase: envVars.MONGO_DATABASE,

    // Generator config

    generatorHost: "https://nmjh6u64ugpevanhyy5oongftm0zwmag.lambda-url.us-west-2.on.aws",

    EXERCISE_THUMBNAIL_BASE_PATH: envVars.EXERCISE_THUMBNAIL_BASE_PATH || "exercises/thumbnails/",
    EXERCISE_AUDIO_BASE_PATH: envVars.EXERCISE_AUDIO_BASE_PATH || "exercises/audio/",
    sessionAge: 5 * 24 * 60 * 60 * 1000, // 5 days in milliseconds
    sessionDomain: envVars.SESSION_DOMAIN,
    maxFreeToken: 20,

    threeInOnePlanId: envVars.THREE_IN_ONE_PLAN_ID,
    plusPlanId: envVars.PLUS_PLAN_ID,
    premiumPlanId: envVars.PREMIUM_PLAN_ID,

    enableWelcomeExercise: envVars.ENABLE_WELCOME_EXERCISE == 'true' || false,
    isCatherineEnv: envVars.IS_CATHERINE_ENV == 'true' || false,
};

export default config;
