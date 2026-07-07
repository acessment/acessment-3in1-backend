import swaggerJsdoc from "swagger-jsdoc";
import swaggerUi from "swagger-ui-express";
import type { Express } from "express";
import config from "./config.js";

const options: swaggerJsdoc.Options = {
    definition: {
        openapi: "3.0.0",
        info: {
            title: "Institution Assessment System API",
            version: "1.0.0",
            description:
                "RESTful API for the Institution Assessment System - A comprehensive platform for educational assessment management",
            contact: {
                name: "API Support",
                email: "support@assessment.com",
            },
            license: {
                name: "MIT",
                url: "https://opensource.org/licenses/MIT",
            },
        },
        servers: [
            {
                url: `http://localhost:${config.port}`,
                description: "Development server",
            },
            {
                url: `http://host.docker.internal:${config.port}`,
                description: "Docker development server",
            },
        ],
        components: {
            securitySchemes: {
                BearerAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT",
                    description: "Firebase JWT token",
                },
            },
            schemas: {
                Error: {
                    type: "object",
                    properties: {
                        message: {
                            type: "string",
                            description: "Error message",
                        },
                        code: {
                            type: "integer",
                            description: "Error code",
                        },
                        timestamp: {
                            type: "string",
                            format: "date-time",
                            description: "Error timestamp",
                        },
                    },
                },
                ValidationError: {
                    type: "object",
                    properties: {
                        message: {
                            type: "string",
                            example: "Validation failed",
                        },
                        errors: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    field: {
                                        type: "string",
                                        description: "Field name",
                                    },
                                    message: {
                                        type: "string",
                                        description: "Field error message",
                                    },
                                },
                            },
                        },
                    },
                },
                User: {
                    type: "object",
                    properties: {
                        _id: {
                            type: "string",
                            description: "User ID",
                        },
                        email: {
                            type: "string",
                            format: "email",
                            description: "User email address",
                        },
                        name: {
                            type: "string",
                            description: "User full name",
                        },
                        role: {
                            type: "string",
                            enum: ["ADMIN", "TEACHER", "STUDENT"],
                            description: "User role",
                        },
                        institutionId: {
                            type: "string",
                            description: "Institution ID",
                        },
                        status: {
                            type: "string",
                            enum: ["ACTIVE", "INACTIVE", "SUSPENDED"],
                            description: "User status",
                        },
                        createdAt: {
                            type: "string",
                            format: "date-time",
                        },
                        updatedAt: {
                            type: "string",
                            format: "date-time",
                        },
                    },
                },
                Homework: {
                    type: "object",
                    properties: {
                        _id: {
                            type: "string",
                            description: "Homework ID",
                        },
                        title: {
                            type: "string",
                            description: "Homework title",
                        },
                        description: {
                            type: "string",
                            description: "Homework description",
                        },
                        dueDate: {
                            type: "string",
                            format: "date-time",
                            description: "Due date",
                        },
                        isPublished: {
                            type: "boolean",
                            description: "Publication status",
                        },
                        pointsTotal: {
                            type: "integer",
                            description: "Total points available",
                        },
                        exerciseId: {
                            type: "string",
                            description: "Related exercise ID",
                        },
                        institutionId: {
                            type: "string",
                            description: "Institution ID",
                        },
                        createdAt: {
                            type: "string",
                            format: "date-time",
                        },
                        updatedAt: {
                            type: "string",
                            format: "date-time",
                        },
                    },
                },
                Exercise: {
                    type: "object",
                    properties: {
                        _id: {
                            type: "string",
                            description: "Exercise ID",
                        },
                        title: {
                            type: "string",
                            description: "Exercise title",
                        },
                        description: {
                            type: "string",
                            description: "Exercise description",
                        },
                        category: {
                            type: "string",
                            enum: ["MATH", "SCIENCE", "ENGLISH", "HISTORY", "OTHER"],
                            description: "Exercise category",
                        },
                        difficulty: {
                            type: "string",
                            enum: ["EASY", "MEDIUM", "HARD"],
                            description: "Difficulty level",
                        },
                        institutionId: {
                            type: "string",
                            description: "Institution ID",
                        },
                    },
                },
                School: {
                    type: "object",
                    properties: {
                        _id: {
                            type: "string",
                            description: "School ID",
                        },
                        name: {
                            type: "string",
                            description: "School name",
                        },
                        address: {
                            type: "string",
                            description: "School address",
                        },
                        institutionId: {
                            type: "string",
                            description: "Institution ID",
                        },
                    },
                },
                ClassGroup: {
                    type: "object",
                    properties: {
                        _id: {
                            type: "string",
                            description: "Class group ID",
                        },
                        name: {
                            type: "string",
                            description: "Class group name",
                        },
                        grade: {
                            type: "string",
                            enum: ["K1", "K2", "P1", "P2", "P3", "P4", "P5", "P6"],
                            description: "Grade level",
                        },
                        schoolId: {
                            type: "string",
                            description: "School ID",
                        },
                        institutionId: {
                            type: "string",
                            description: "Institution ID",
                        },
                    },
                },
                AuditTrail: {
                    type: "object",
                    properties: {
                        _id: {
                            type: "string",
                            description: "Audit trail ID",
                        },
                        entityType: {
                            type: "string",
                            enum: ["School", "USER", "ClassGroup", "Exercise", "Homework"],
                            description: "Type of entity being audited",
                        },
                        actionType: {
                            type: "string",
                            enum: ["CREATE", "UPDATE", "DELETE"],
                            description: "Type of action performed",
                        },
                        actionMessage: {
                            type: "string",
                            description: "Human-readable description of the action",
                        },
                        entityId: {
                            type: "string",
                            description: "ID of the entity being audited",
                        },
                        userId: {
                            type: "string",
                            description: "ID of user who performed the action",
                        },
                        institutionId: {
                            type: "string",
                            description: "Institution ID",
                        },
                        createdAt: {
                            type: "string",
                            format: "date-time",
                        },
                    },
                },
                PaginationResponse: {
                    type: "object",
                    properties: {
                        content: {
                            type: "array",
                            items: {},
                            description: "Array of data items",
                        },
                        pageable: {
                            type: "object",
                            properties: {
                                pageNumber: {
                                    type: "integer",
                                    description: "0-indexed current page number",
                                },
                                pageSize: {
                                    type: "integer",
                                    description: "Number of items per page",
                                },
                                sort: {
                                    type: "object",
                                    description: "Sort configuration",
                                },
                                offset: {
                                    type: "integer",
                                    description: "Number of items to skip",
                                },
                                unpaged: {
                                    type: "boolean",
                                },
                                paged: {
                                    type: "boolean",
                                },
                            },
                        },
                        totalElements: {
                            type: "integer",
                            description: "Total number of items",
                        },
                        totalPages: {
                            type: "integer",
                            description: "Total number of pages",
                        },
                        last: {
                            type: "boolean",
                            description: "Whether this is the last page",
                        },
                        first: {
                            type: "boolean",
                            description: "Whether this is the first page",
                        },
                        numberOfElements: {
                            type: "integer",
                            description: "Number of items in current page",
                        },
                        size: {
                            type: "integer",
                            description: "Page size",
                        },
                        number: {
                            type: "integer",
                            description: "Current page number",
                        },
                        sort: {
                            type: "object",
                            description: "Sort information",
                        },
                        empty: {
                            type: "boolean",
                            description: "Whether the page is empty",
                        },
                    },
                },
            },
            responses: {
                Unauthorized: {
                    description: "Authentication required",
                    content: {
                        "application/json": {
                            schema: {
                                $ref: "#/components/schemas/Error",
                            },
                        },
                    },
                },
                Forbidden: {
                    description: "Access forbidden",
                    content: {
                        "application/json": {
                            schema: {
                                $ref: "#/components/schemas/Error",
                            },
                        },
                    },
                },
                NotFound: {
                    description: "Resource not found",
                    content: {
                        "application/json": {
                            schema: {
                                $ref: "#/components/schemas/Error",
                            },
                        },
                    },
                },
                ValidationError: {
                    description: "Validation failed",
                    content: {
                        "application/json": {
                            schema: {
                                $ref: "#/components/schemas/ValidationError",
                            },
                        },
                    },
                },
                InternalServerError: {
                    description: "Internal server error",
                    content: {
                        "application/json": {
                            schema: {
                                $ref: "#/components/schemas/Error",
                            },
                        },
                    },
                },
            },
        },
        security: [
            {
                BearerAuth: [],
            },
        ],
    },
    apis: ["./src/routers/*.ts", "./src/controllers/*.ts", "./src/index.ts"],
};

const specs = swaggerJsdoc(options);

export const setupSwagger = (app: Express): void => {
    // Only enable Swagger in development
    if (config.nodeEnv === "development") {
        app.use(
            "/api-docs",
            swaggerUi.serve,
            swaggerUi.setup(specs, {
                explorer: true,
                customCss: ".swagger-ui .topbar { display: none }",
                customSiteTitle: "Assessment API Documentation",
                swaggerOptions: {
                    docExpansion: "none",
                    defaultModelExpandDepth: 2,
                    defaultModelsExpandDepth: 1,
                    displayRequestDuration: true,
                    filter: true,
                    showExtensions: true,
                    showCommonExtensions: true,
                },
            })
        );

        // Redirect /docs to /api-docs for convenience
        app.get("/docs", (req, res) => {
            res.redirect("/api-docs");
        });

        console.log("📚 Swagger documentation available at http://localhost:" + config.port + "/api-docs");
    }
};

export default specs;
