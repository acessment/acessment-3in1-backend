# GitHub Copilot Instructions for Institution Assessment System

## Project Overview

This is an **Express.js + TypeScript backend** for an educational assessment platform. It uses **MongoDB with Mongoose**, **Firebase Authentication**, and **Stripe payments**.

## Core Architecture Principles

### 🗄️ Database Architecture

**Note:** Despite the naming suggesting "multi-tenant", this application uses a **single database** with connection pooling managed by `MongoConnectionManager`. This is not a true multi-tenant (database-per-tenant) architecture.

-   **Connection-scoped models** - Uses `connection.model()` pattern instead of global models for better testability and connection management
-   **Always use connection-scoped models**: `connection.model('ModelName', schema)`
-   **Model Factory Pattern**: Use `getModels(connection)` from `src/models/modelFactory.ts` for type-safe model access
-   **Connection pooling**: Managed via `MongoConnectionManager` (maxPoolSize: 20, minPoolSize: 5)
-   **Single database**: All data stored in one MongoDB database specified by `MONGO_DATABASE` env var

```typescript
// ✅ CORRECT - Use connection-scoped models
const connection = req.mongoConnection || (await MongoConnectionManager.getInstance().getConnection());
const { User, Homework } = getModels(connection);
const user = await User.findById(userId);

// ❌ WRONG - Never create global models
import User from "../models/User"; // This creates a global model
```

### 🔐 Authentication & Authorization

-   **Firebase JWT tokens** validated in `authMiddleware.ts`
-   **Current user context**: Available via `req.currentUser` (userId, roles, institutionId)
-   **Role-based access**: Use `checkHasRoles(['ADMIN', 'TEACHER'])` middleware

### 📊 Data Access Patterns

#### Controllers

-   Handle HTTP requests/responses
-   Manage database sessions and transactions
-   Use `getModels(connection)` to access models
-   Never directly import model files

#### Repository Pattern (Optional)

-   Used for complex queries (e.g., `PaymentRepository`, `AccountSummaryViewRepository`)
-   Accept `connection` as first parameter
-   Export pure functions, not classes

#### Models (`src/models/`)

-   Define Mongoose schemas only (no `mongoose.model()` calls)
-   Use TypeScript interfaces for type safety
-   Include audit plugin for change tracking: `schema.plugin(auditPlugin)`
-   Enums stored in `src/enums/` and shared across models

### 🎯 Key Technical Patterns

#### API Response Format

```typescript
// Paginated responses
interface IPagination<T> {
    data: T[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

// Success: res.status(200).json(data)
// Error: res.status(4xx).json({ error: string, message: string })
```

#### Validation

-   Use `express-validator` in `src/validators/`
-   Apply via middleware: `validate(validatorName)`
-   Handle errors with `validationHandler` middleware

#### File Uploads

-   Use Multer middleware for file handling
-   Store in AWS S3 via `s3Service.ts`
-   File paths follow convention: `exercises/thumbnails/`, `exercises/audio/`

#### Audit Trail System

-   Automatic change tracking via `AuditPlugin`
-   Logs CREATE, UPDATE, DELETE, BULK_UPDATE operations
-   Human-readable change descriptions in `formatChanges.ts`
-   Query audit history via `/api/audit-trail` endpoints

## Technology Stack

### Core Dependencies

-   **Express 4.17**: Web framework
-   **TypeScript 5.8**: Type safety with `strict: true`
-   **Mongoose 8.x**: MongoDB ODM (NO global models, connection-scoped only)
-   **Firebase Admin SDK**: Authentication
-   **Stripe SDK**: Payment processing (API version `2025-12-15.clover`)

### Security & Middleware

-   **Helmet**: Security headers
-   **CORS**: Cross-origin resource sharing (configured in `corsConfig.ts`)
-   **Rate Limiting**: API abuse prevention
-   **JWT Validation**: Firebase token verification

### Development Tools

-   **Vitest**: Testing framework (44+ test cases)
-   **ESLint**: Linting with TypeScript rules
-   **Pino**: High-performance logging
-   **Swagger/OpenAPI**: API documentation at `/api-docs`

## File Structure & Conventions

```
src/
├── controllers/       # HTTP handlers (use getModels, manage sessions)
├── routers/          # Route definitions + validation middlewares
├── models/           # Mongoose schemas (NO global models)
│   └── modelFactory.ts  # Returns typed, connection-scoped models
├── repository/       # Complex query logic (optional pattern)
├── middlewares/      # Auth, validation, error handling
├── services/         # External integrations (Firebase, S3, Stripe, Generator AI)
├── utils/            # Helpers (audit, pagination, encryption, S3)
├── validators/       # express-validator schemas
├── enums/            # Shared enums (RoleEnum, InstEnum, PaymentStatusEnum)
├── types/            # TypeScript type definitions
├── config/           # App config, MongoConnectionManager, logger, Stripe
└── plugins/          # Mongoose plugins (AuditPlugin)
```

## Common Tasks

### Creating a New API Endpoint

1. Define routes in `src/routers/[feature]Router.ts`
2. Create controller in `src/controllers/[feature]Controller.ts`
3. Add validation in `src/validators/[feature]Validator.ts`
4. Use `getModels(connection)` to access database models
5. Document with JSDoc for Swagger generation

### Adding a New Model

1. Create schema in `src/models/[ModelName].ts` (export schema, NOT model)
2. Add to `modelFactory.ts` with: `const ModelName = connection.model('ModelName', ModelNameSchema);`
3. Update `Models` type export
4. Add audit plugin if change tracking needed: `schema.plugin(auditPlugin)`
5. Create relevant enums in `src/enums/`

### Working with Stripe Payments

-   Configuration: `src/config/stripeConfig.ts` (API version: `2025-12-15.clover`)
-   Webhook handling: `src/services/webhookService.ts` (6 event handlers)
-   Payment models: `src/models/Payment.ts` (status lifecycle tracking)
-   Controllers: `src/controllers/paymentController.ts` (10 endpoints)
-   **Important**: Stripe SDK uses snake_case properties, may require `as any` type assertions for newer SDK versions

### Error Handling

-   Use `try-catch` in all async controller functions
-   Log errors with `logger.error(\`Message: ${error}\`)` (template strings required)
-   Return structured errors: `res.status(500).json({ error: "...", message: "..." })`
-   Global error middleware in `errorMiddleware.ts`

## Environment Variables

Required in `.env`:

-   `MONGODB_URI`: MongoDB connection string
-   `FIREBASE_CREDENTIAL`: Firebase service account JSON
-   `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`: S3 credentials
-   `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`: Stripe API keys
-   `CLIENT_DOMAIN`: Frontend URL for CORS/redirects
-   `NODE_ENV`: development | production | test | uat

## Testing Guidelines

-   Use Vitest for unit/integration tests
-   Test files in `test/` directory
-   Mock MongoDB with `mongodb-memory-server`
-   Test coverage for: repositories, audit plugin, utilities
-   Run: `npm test` or `npm run dev` for watch mode

## Coding Standards

-   **TypeScript strict mode enabled** (`noImplicitAny: false` for flexibility)
-   **ESM modules**: Use `.js` extensions in imports
-   **No global models**: Always pass `connection` parameter
-   **Async/await**: Preferred over promises/callbacks
-   **Type safety**: Use interfaces/types from `src/types/`
-   **Logging**: Use Pino logger, not `console.log`
-   **File naming**: camelCase for files, PascalCase for classes/models

## Common Pitfalls to Avoid

❌ **DON'T create global Mongoose models**

```typescript
const User = mongoose.model("User", userSchema); // WRONG
```

❌ **DON'T use logger with multiple arguments**

```typescript
logger.error('Error:', error); // WRONG - causes TypeScript errors
logger.error(\`Error: ${error}\`); // CORRECT - use template strings
```

❌ **DON'T use outdated Stripe API versions**

```typescript
apiVersion: "2024-12-18.acacia"; // OLD
apiVersion: "2025-12-15.clover"; // CURRENT
```

## Key Files to Reference

-   **Connection Management**: `src/config/MongoConnectionManager.ts`
-   **Model Factory**: `src/models/modelFactory.ts`
-   **Auth Middleware**: `src/middlewares/authMiddleware.ts`
-   **Type Definitions**: `src/types/express-types.ts` (extends Express.Request)
-   **App Bootstrap**: `src/index.ts` (server startup, connection warm-up)
-   **Stripe Integration**: `src/config/stripeConfig.ts`, `src/services/webhookService.ts`
-   **Audit System**: `src/plugins/AuditPlugin/` (automatic change tracking)

## API Endpoints

Main routes mounted in `src/app.ts`:

-   `/api/auth` - Authentication (login, register, verify)
-   `/api/users` - User management
-   `/api/schools` - School/institution management
-   `/api/class-groups` - Class/group management
-   `/api/exercises` - Exercise/question bank
-   `/api/homework` - Homework assignments
-   `/api/generator` - AI content generation
-   `/api/payments` - Stripe integration (subscriptions, webhooks)
-   `/api/audit-trail` - Audit log queries
-   `/api/company-setting` - Institution settings
-   `/api-docs` - Swagger documentation

## Performance Considerations

-   **Connection pooling**: Configured in MongoConnectionManager (maxPoolSize: 20)
-   **Query optimization**: Use indexes, aggregation pipelines, early filtering
-   **Pagination**: Always return `IPagination` format for lists
-   **Rate limiting**: Applied globally via `express-rate-limit`
-   **Compression**: Enabled for all responses

---

**When in doubt**: Check existing implementations in controllers/routers, follow the multi-tenant connection pattern, and always use `getModels(connection)` for database access.
