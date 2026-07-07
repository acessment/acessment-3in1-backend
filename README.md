# Institution Assessment System API

A comprehensive Express.js backend for the Institution Assessment System supporting multi-tenant architecture, educational assessment management, homework tracking, and advanced audit functionality with real-time change detection.

## ✨ Key Features

- 🏢 **Multi-Tenant Architecture**: Database-per-tenant isolation with dynamic connection management
- 🔐 **Firebase Authentication**: JWT-based authentication with role-based access control
- 📊 **Advanced Audit System**: Real-time change tracking with human-readable audit trails
- 📚 **Swagger Documentation**: Interactive API documentation and testing interface
- 🐳 **Docker Support**: Full containerization with Docker Compose
- 🧪 **Comprehensive Testing**: 44+ test cases covering audit, repositories, and utilities
- ⚡ **Performance Optimized**: Query optimization, caching, and connection pooling
- 🔒 **Security First**: Helmet, CORS, rate limiting, and data encryption

## 🚀 Tech Stack

### Core Framework
- **Node.js 16+**: JavaScript runtime environment
- **Express.js**: Web framework with TypeScript support
- **TypeScript**: Type-safe development with strict configurations
- **Mongoose 8.x**: MongoDB ODM with advanced aggregation pipelines

### Authentication & Security
- **Firebase Admin SDK**: Authentication and authorization
- **JWT**: Token-based authentication with role claims
- **Helmet**: Security headers and XSS protection
- **CORS**: Cross-origin resource sharing configuration
- **Express Rate Limit**: API rate limiting and abuse prevention

### Data & Storage
- **MongoDB**: Document database with multi-tenant support
- **AWS S3**: File storage and management
- **Excel Processing**: XLSX import/export functionality
- **Data Encryption**: Built-in encryption utilities

### Development & Deployment
- **Swagger/OpenAPI 3.0**: API documentation and testing
- **Vitest**: Modern testing framework with TypeScript support
- **Docker & Docker Compose**: Containerization and orchestration
- **ESLint**: Code linting with TypeScript rules
- **Pino**: High-performance logging

### Additional Libraries
- **Express Validator**: Request validation middleware
- **Multer**: File upload handling with type safety
- **Compression**: Response compression
- **Morgan**: HTTP request logging
- **UUID**: Unique identifier generation

## Project Structure
```
inst-acessment-express/
├─ src/
│  ├─ controllers/         # HTTP request handlers (use getModels(connection), manage sessions/tx)
│  ├─ routers/             # Express routers: route -> controller + validation middlewares
│  ├─ models/              # Mongoose schemas and model files (no global models)
│  │  └─ modelFactory.ts   # Returns connection-scoped models (reuse connection.models.*)
│  ├─ enums/               # Shared enums (e.g., InstEnum, RoleEnum, AuditEntityType)
│  ├─ config/              # App config and MongoConnectionManager (pooling, warm-up, timeouts)
│  ├─ middlewares/         # Auth (JWT/Firebase), validation, error handling
│  ├─ services/            # External integrations (e.g., Firebase Admin)
│  ├─ utils/               # Helpers (audit logging, pagination, encryption, S3, etc.)
│  ├─ app.ts               # Express app wiring (middlewares, routers)
│  └─ index.ts             # Server bootstrap (env, warm-up, start listening)
├─ migrations/             # DB migration scripts (indexes/data changes per release)
├─ dist/                   # Compiled JS output (runtime uses this)
├─ fly.toml                # Fly.io deployment config
├─ .env*                   # Environment configuration
└─ package.json
```


## 🎯 Core Features

### 🔐 Authentication & Authorization
- **Firebase JWT Integration**: Secure token-based authentication
- **Role-Based Access Control**: Multi-level permission system
- **Institution Isolation**: Database-per-tenant architecture
- **Automatic Token Validation**: Middleware-based auth checking

### 📊 Advanced Audit System
- **Real-Time Change Tracking**: Automatic document change detection
- **Human-Readable Audit Messages**: Formatted change descriptions
- **Comprehensive Coverage**: All CRUD operations logged
- **Audit Trail API**: Query and filter audit history
- **Change Comparison**: Before/after value tracking with smart formatting

### 🗄️ Database & Performance
- **MongoDB Integration**: Advanced aggregation pipelines with early filtering
- **Connection Pooling**: Optimized database connection management
- **Query Optimization**: Indexed queries with performance monitoring
- **Pagination Support**: Consistent IPagination format across endpoints
- **Multi-Tenant Architecture**: Isolated database connections per institution

### 📈 Analytics & Reporting
- **Account Summary Views**: Aggregated user statistics and progress tracking
- **Homework Analytics**: Assignment completion rates and performance metrics
- **Real-Time Dashboards**: Live data updates with optimized queries
- **Export Functionality**: Excel-based reporting with customizable formats

### 🛡️ Security & Compliance
- **Helmet Security**: XSS protection, CSRF prevention, and security headers
- **CORS Configuration**: Flexible cross-origin resource sharing
- **Rate Limiting**: API abuse prevention with configurable limits
- **Data Encryption**: Built-in utilities for sensitive data protection
- **Input Validation**: Comprehensive Express Validator middleware

### 🚀 Developer Experience
- **TypeScript**: Full type safety with strict configurations
- **Swagger Documentation**: Interactive API testing and documentation
- **Hot Reload**: Development server with automatic restart
- **Comprehensive Testing**: 44+ test cases covering critical functionality
- **ESLint Integration**: Code quality enforcement
- **Centralized Configuration**: Environment-based settings management

## Database Collections

- **Exercise**: Assessment exercises and questions
- **Homework**: Student homework assignments and submissions
- **User**: System users with role-based permissions
- **School**: Educational institutions
- **ClassGroup**: Class groupings and student assignments
- **CompanySetting**: Institution-specific configuration
- **AuditTrail**: System activity and change tracking



## Getting Started

### Prerequisites
- **Node.js** (v14 or higher)
- **MongoDB** (local or Atlas)
- **Firebase Project** with Admin SDK
- **AWS Account** (for S3 operations)

### Installation & Setup

1. **Clone the repository and navigate to server directory:**
   ```bash
   git clone <repository-url>
   cd inst-assessment-backend/server
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Set up environment variables:**
   ```bash
   cp .env.development .env
   ```
   Then edit `.env` with your actual configuration values.

4. **Run the app
    ```bash
   npm run dev
   ```



### 📋 Available Scripts

- **Development:**
  - `npm run dev` - Start development server with hot reload
  - `npm run build` - Build TypeScript to JavaScript
  - `npm run start` - Start production server
  - `npm run uat` - Start UAT environment

- **Testing:**
  - `npm test` - Run all tests with Vitest
  - `npm run test:watch` - Run tests in watch mode
  - `npm run test:coverage` - Generate test coverage report

- **Code Quality:**
  - `npm run lint` - Run ESLint code analysis
  - `npm run type-check` - TypeScript type checking

- **Database:**
  - `npm run migrate` - Run database migrations

## 📖 API Documentation

### Swagger/OpenAPI Documentation

Interactive API documentation is available when running in development mode:

**🌐 Access Swagger UI:** [http://localhost:8080/api-docs](http://localhost:8080/api-docs)

The Swagger documentation includes:
- 📋 **Complete API Reference**: All endpoints with request/response schemas
- 🔐 **Authentication Examples**: JWT token usage and Firebase integration
- 🧪 **Interactive Testing**: Try API calls directly from the browser
- 📊 **Schema Definitions**: Detailed data models and validation rules
- 🔄 **Response Examples**: Sample responses for all endpoints

### Core API Endpoints

| Endpoint Category | Base Path | Description |
|-------------------|-----------|-------------|
| **Authentication** | `/api/auth` | User login, registration, and token management |
| **Users** | `/api/users` | User management and profile operations |
| **Schools** | `/api/schools` | Institution management and configuration |
| **Class Groups** | `/api/classgroups` | Class organization and student assignments |
| **Exercises** | `/api/exercises` | Assessment creation and management |
| **Homework** | `/api/homework` | Assignment distribution and tracking |
| **Audit Trails** | `/api/audit-trails` | System activity and change history |
| **Generator** | `/api/generator` | Dynamic content generation utilities |

### Authentication

All API endpoints (except public routes) require Firebase JWT authentication:

```bash
# Include JWT token in Authorization header
Authorization: Bearer <firebase-jwt-token>
```

### Rate Limiting

API endpoints are protected with rate limiting:
- **General endpoints**: 100 requests per 15 minutes per IP
- **Authentication endpoints**: 5 requests per 15 minutes per IP

## 🔧 Environment Configuration

### Environment Files

The application supports multiple environment configurations:

- **`.env.local`** - Local development (Git ignored)
- **`.env.docker`** - Docker development environment
- **`.env.development`** - Development environment template
- **`.env.uat`** - User acceptance testing
- **`.env.production`** - Production configuration

### Required Environment Variables

```env
# Server Configuration
NODE_ENV=development|uat|production
PORT=8080
HOST=localhost
LOG_LEVEL=debug|info|warn|error

# Database
MONGODB_URI=mongodb://localhost:27017
MONGODB_DEFAULT_DB=institution_assessment

# Firebase Authentication
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com

# AWS S3 Storage
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_REGION=us-east-1
AWS_S3_BUCKET_NAME=your-bucket-name

# Security
JWT_SECRET=your-super-secret-jwt-key-minimum-32-characters
ENCRYPTION_KEY=your-32-character-encryption-key-here

# Feature Configuration
ENABLE_SWAGGER=true
ENABLE_AUDIT_LOGGING=true
```

### Firebase Service Account Files

Place your Firebase service account JSON files in the project root:
- `firebase-service-account-development.json`
- `firebase-service-account-uat.json`
- `firebase-service-account-production.json`

## 🧪 Testing Framework

### Test Coverage Overview

The application includes comprehensive test coverage with **44+ test cases** across critical functionality:

| Test Category | Files | Test Count | Coverage Area |
|---------------|-------|------------|---------------|
| **Audit Plugins** | 3 files | 44 tests | Document comparison, change formatting, audit handlers |
| **Repository Layer** | 11 files | Various | Data access patterns, aggregation pipelines |

### Test Structure

```
test/
├── plugins/
│   └── auditPlugin.spec.ts              # Core audit functionality (44 tests)
└── repository/
    ├── AccountSummaryViewRepository.findUserSummariesByFilters.spec.ts
    ├── AccountSummaryViewRepository.getAccountSummariesByFilters.spec.ts
    ├── HomeworkSummaryViewRepository.findHomeworkSummaries.spec.ts
    └── ...                               # 11 repository test files
```

### Audit System Tests

**Document Comparison Tests (27 tests):**
- Field addition, modification, and deletion detection
- Array manipulation (push, pull, set operations)
- Nested object change tracking
- Edge cases and type handling

**Change Formatting Tests (14 tests):**
- Human-readable message generation
- Value truncation for large content
- Type-specific formatting (strings, numbers, objects, arrays)
- Special character handling and sanitization

**Audit Handlers Tests (3 tests):**
- Pre/post middleware execution
- Integration with Mongoose operations
- Error handling and edge cases

### Running Tests

```bash
# Run all tests
npm test

# Run tests with coverage report
npm run test:coverage

# Run tests in watch mode (development)
npm run test:watch

# Run specific test file
npm test -- auditPlugin.spec.ts

# Run tests with verbose output
npm test -- --reporter=verbose
```

### Test Configuration

Tests are configured with Vitest for:
- **TypeScript Support**: Native TS execution without compilation
- **Fast Execution**: Parallel test running
- **Coverage Reporting**: Built-in code coverage analysis
- **Mocking Support**: Comprehensive mocking capabilities
- **Watch Mode**: Automatic re-running on file changes

## 🐳 Docker Support

### Development with Docker

**Quick Start:**
```bash
# Start all services
docker-compose up -d

# View application logs
docker-compose logs -f app

# Stop all services
docker-compose down
```

**Services:**
- **App Container**: Node.js application with hot reload
- **MongoDB Container**: Database with persistent volume
- **Network**: Isolated Docker network for service communication

### Production Deployment

```bash
# Production deployment
docker-compose -f docker-compose.prod.yml up -d

# Scale application instances
docker-compose -f docker-compose.prod.yml up -d --scale app=3
```

### Docker Configuration

| File | Purpose | Environment |
|------|---------|-------------|
| `Dockerfile` | Application container definition | All |
| `docker-compose.yml` | Development services | Development |
| `docker-compose.prod.yml` | Production services | Production |
| `.env.docker.template` | Docker environment template | Docker |

## 📚 Architecture Documentation

### Multi-Tenant Design

The application implements a **database-per-tenant** architecture:
- Each institution has an isolated database
- Connection pooling manages multiple database connections
- JWT tokens include institution context for automatic routing
- Shared utilities and models across tenants

### Audit System Architecture

```mermaid
graph TD
    A[Mongoose Operation] --> B[AuditPlugin Pre-Hook]
    B --> C[Capture Original Document]
    C --> D[Execute Operation]
    D --> E[AuditPlugin Post-Hook]
    E --> F[Compare Documents]
    F --> G[Format Changes]
    G --> H[Save Audit Trail]
```

### Key Components:
- **compareDocuments**: Deep comparison utility with array and object handling
- **formatChanges**: Converts changes to human-readable format
- **AuditPlugin**: Mongoose plugin for automatic audit trail generation
- **AuditTrail Model**: Stores formatted audit entries with metadata

## 🔧 Troubleshooting

### Common Issues & Solutions

**🚨 MongoDB Connection Failed**
```bash
# Check MongoDB service status
docker-compose ps mongodb

# Restart MongoDB service
docker-compose restart mongodb

# Check connection string format
# Ensure MONGODB_URI uses correct host (localhost vs mongodb for Docker)
```

**🚨 Firebase Authentication Error**
```bash
# Verify Firebase service account file exists
ls firebase-service-account-*.json

# Check environment variables
echo $FIREBASE_PROJECT_ID
echo $FIREBASE_CLIENT_EMAIL

# Validate JSON format
cat firebase-service-account-development.json | jq .
```

**🚨 Swagger Documentation Not Loading**
```bash
# Ensure Swagger is enabled in development
ENABLE_SWAGGER=true

# Check if running in development mode
NODE_ENV=development

# Access Swagger at: http://localhost:8080/api-docs
```

**🚨 Docker Container Issues**
```bash
# Check container logs
docker-compose logs app

# Rebuild containers
docker-compose build --no-cache

# Reset Docker environment
docker-compose down -v && docker-compose up -d
```

### Performance Optimization Tips

1. **Database Indexes**: Ensure proper indexing for frequently queried fields
2. **Connection Pooling**: Configure MongoDB connection pool size based on load
3. **Caching**: Implement Redis caching for frequently accessed data
4. **Query Optimization**: Use MongoDB aggregation pipelines for complex queries
5. **File Upload**: Configure appropriate file size limits and storage strategies

## 📞 Support & Contributing

### Development Workflow

1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feature/amazing-feature`)
3. **Commit** your changes (`git commit -m 'Add some amazing feature'`)
4. **Push** to the branch (`git push origin feature/amazing-feature`)
5. **Open** a Pull Request

### Code Standards

- **TypeScript**: Use strict type checking
- **ESLint**: Follow configured linting rules
- **Testing**: Add tests for new features
- **Documentation**: Update API documentation for endpoint changes
- **Commit Messages**: Use conventional commit format

### Getting Help

- **Issues**: Report bugs and request features via GitHub Issues
- **Documentation**: Check Swagger documentation at `/api-docs`
- **Testing**: Run test suite to validate your changes
- **Logs**: Check application logs for debugging information

---

**🎯 Project Status**: Active Development | **🔄 Version**: 1.0.0 | **📅 Last Updated**: January 2025




## Environment Configuration

The application uses a centralized configuration system for managing environment variables. All environment variables are defined and accessed through the `config.ts` file.



### Setting Up Environment Variables

1. Copy the development environment file:
   ```bash
   cp .env.development .env
   ```

2. Edit the `.env` file with your actual configuration values.

### Configuration Categories

The centralized configuration includes:

- **Server**: Port and environment settings
- **MongoDB**: Connection URIs for different environments
- **AWS S3**: Access credentials and bucket configuration
- **Firebase Admin**: Service account paths
- **Encryption**: Keys for data encryption/decryption
- **CORS**: Domain whitelisting
- **Generator**: External service configuration

## Multi-Tenant Architecture

This project uses a database-per-tenant strategy with dynamic, per-request MongoDB connections. Each request is routed to the correct database using the institutionId from the authenticated user’s claims.

Key points
- Strategy: One MongoDB database per tenant (institution). Data is isolated at the database level.
- Connection manager: MongoConnectionManager selects the DB by InstEnum and returns a scoped mongoose.Connection.
- Models per connection: Models are created from getModels(connection) so all CRUD/aggregations run against the tenant’s DB.
- No institutionId field required in models for isolation (isolation is at DB level). Keep it only if your analytics/reporting require it.

Request flow
1) JWT middleware validates the Firebase token and attaches claims:
```typescript
const institutionId = req.currentUser?.institutionId as InstEnum;
```
2) Controller resolves the tenant connection and uses connection-scoped models:
```typescript
import MongoConnectionManager from "./config/MongoConnectionManager";
import { getModels } from "./models/modelFactory";

const institutionId = req.currentUser?.institutionId as InstEnum;
const connection = await MongoConnectionManager.getInstance().getConnection(String(institutionId));
const { User, School, ClassGroup } = getModels(connection);

// Example with a transaction
const session = await connection.startSession();
session.startTransaction();
try {
  const user = await User.findById(id).session(session);
  // ... mutate and save ...
  await session.commitTransaction();
} catch (e) {
  await session.abortTransaction();
  throw e;
} finally {
  await session.endSession();
}
```

Connection management
- Warm-up at startup (recommended for small tenant counts):
```typescript
await MongoConnectionManager.getInstance().warmUp(Object.values(InstEnum));
```

Repository & utilities
- Repositories accept a mongoose.Connection and resolve models via getModels(connection).
- Utilities that hit the DB also accept a connection (or models) instead of importing global models.
- Avoid default-connection models. Always use connection-scoped models from getModels(connection).

Aggregations and lookups
- $lookup operates within the same tenant DB. Explicit collection names are set on models to avoid implicit pluralization issues.

Add a new tenant
1) Add the new institution to InstEnum.
2) Ensure getDatabaseName(institutionId) maps to the intended DB name.
3) Optionally add the tenant to warmUp in index.ts.

Migration note (if coming from single-DB with institutionId field)
- You can keep the field for backward compatibility or analytics, but it’s no longer required for isolation when using database-per-tenant.




### JWT Token Processing
The application includes optimized JWT utilities for extracting user claims:

- **JwtMiddleware** - validate firebase token and add user claims data to req object

-- **retrive user claims data**

```
 // Attach user info to request.currentUser
        req.currentUser = {
            userId: decodedToken.user_id,
            roles: decodedToken.roles || [],
            institutionId: decodedToken.institutionId || null,  // for multiternant
        };
```
-- get claims data in controller
```typescript
// Extract full user claims in the controller through request.currentUser
const institutionId = req.currentUser?.institutionId as InstEnum;

```

### Security Features
- **Helmet**: Security headers for XSS, clickjacking protection
- **CORS**: Configurable cross-origin resource sharing
- **Rate Limiting**: API rate limiting to prevent abuse
- **Input Validation**: Comprehensive request validation
- **Data Encryption**: Built-in encryption for sensitive data

## Performance Optimizations

### Database Query Optimization
- **Early Filtering**: Filter documents before expensive operations
- **Compound Indexes**: Optimized indexes for common query patterns
- **Pagination**: IPagination format compatible with Spring Boot
- **Aggregation Pipelines**: Optimized MongoDB aggregation with performance monitoring

### Monitoring & Logging
- **Query Performance Logging**: Automatic logging of slow queries (>1s)
- **Mongoose Query Logging**: Development mode query logging
- **Request Logging**: Morgan HTTP request logging
- **Error Tracking**: Comprehensive error handling and logging

## API Documentation

### Swagger/OpenAPI Documentation

The application includes comprehensive API documentation using Swagger/OpenAPI 3.0, available in development mode.

#### Accessing Documentation

When running in development mode, the API documentation is available at:
- **Swagger UI**: [http://localhost:8080/api-docs](http://localhost:8080/api-docs)
- **Alternative URL**: [http://localhost:8080/docs](http://localhost:8080/docs) (redirects to `/api-docs`)

#### Features

- **Interactive API Testing**: Test endpoints directly from the documentation
- **Request/Response Examples**: Complete examples for all endpoints
- **Schema Documentation**: Detailed data models and validation rules
- **Authentication**: JWT Bearer token authentication examples
- **Error Response Documentation**: Comprehensive error handling examples

#### API Endpoints Overview

| Category | Endpoints | Description |
|----------|-----------|-------------|
| **System** | `GET /`, `GET /health` | Application info and health checks |
| **Users** | `/api/users/*` | User management and profile operations |
| **Homeworks** | `/api/homeworks/*` | Homework creation, assignment, and submission |
| **Exercises** | `/api/exercises/*` | Exercise management (Admin only) |
| **Schools** | `/api/schools/*` | School management |
| **Class Groups** | `/api/class-groups/*` | Class group management |
| **Audit Trails** | `/api/audit-trails/*` | System audit and activity logs |

#### Authentication

Most endpoints require JWT authentication using Firebase tokens:

```bash
# Example authenticated request
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
     http://localhost:8080/api/users/current
```

#### Environment Configuration

Swagger documentation is only available in development mode (`NODE_ENV=development`). In production, the documentation endpoints return 404.

#### Adding Documentation

When creating new endpoints, add Swagger annotations using JSDoc comments:

```javascript
/**
 * @swagger
 * /api/your-endpoint:
 *   get:
 *     summary: Brief description
 *     tags: [Category]
 *     parameters:
 *       - in: query
 *         name: param
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Success response
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/YourSchema'
 */
router.get('/your-endpoint', handler);
```

## API Response Formats

### Standard Pagination (IPagination)
```typescript
{
  content: [...],              // Data array
  pageable: {
    pageNumber: 0,             // 0-indexed current page
    pageSize: 10,              // Items per page
    sort: { ... },             // Sort configuration
    offset: 0,                 // Skip count
    unpaged: false,
    paged: true
  },
  totalPages: 5,               // Total pages
  totalElements: 47,           // Total items
  last: false,                 // Is last page?
  numberOfElements: 10,        // Items in current page
  first: true,                 // Is first page?
  size: 10,                    // Page size
  number: 0,                   // Current page (0-indexed)
  sort: { ... },               // Sort configuration
  empty: false                 // Is result empty?
}
```

### Error Response Format
```typescript
{
  error: "Error type",
  message: "Detailed error message",
  timestamp: "2025-09-14T10:30:00Z",
  path: "/api/endpoint"
}
```



## Development Guidelines

### Code Structure
- **Controllers**: Handle HTTP requests and responses
- **Services**: Business logic and data processing
- **Repository**: Database access layer with optimized queries
- **Middleware**: Authentication, validation, error handling
- **Utils**: Reusable utility functions and services

### TypeScript Best Practices
- Use interfaces for data contracts
- Implement proper error handling with typed exceptions
- Leverage enum types for constants (UserStatus, Roles, etc.)
- Use generic types for reusable components

### Performance Considerations
- Use `.lean()` for read-only MongoDB queries
- Implement pagination for large datasets
- Use compound indexes for frequent query patterns
- Monitor query performance with built-in logging

## Deployment

### Production Checklist
1. Set `NODE_ENV=production`
2. Configure production MongoDB URI
3. Set up proper Firebase service accounts
4. Configure AWS S3 credentials
5. Set strong encryption keys
6. Enable rate limiting
7. Create database indexes

### Docker Support
```dockerfile
# Build stage
FROM node:16-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

# Production stage
FROM node:16-alpine
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## Troubleshooting

### Common Issues
1. **MongoDB Connection**: Check URI format and network connectivity
2. **Firebase Auth**: Verify service account file path and permissions
3. **CORS Errors**: Configure `CLIENT_DOMAIN` in environment variables
4. **Slow Queries**: Check database indexes and query patterns
5. **Memory Issues**: Monitor aggregation pipeline complexity

### Debug Mode
Enable debug logging in development:
```bash
NODE_ENV=development npm run dev
```

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/new-feature`
3. Commit changes: `git commit -m 'Add new feature'`
4. Push to branch: `git push origin feature/new-feature`
5. Submit a pull request

## License

This project is licensed under the ISC License.

## Support

For issues and questions:
- Create an issue in the repository
- Check existing documentation
- Review error logs for debugging information

---

**Last Updated**: September 2025  
**Version**: 1.0.0  
**Node.js Version**: 16+  
**MongoDB Version**: 5.0+

## Migration Plan

### 1. Backup Your Data
- Use `mongodump` to create a backup of your current database before running any migrations:
  ```sh
  mongodump --uri="<your-mongodb-uri>" --out=./db-backup
  ```

### 2. Prepare Migration Scripts
- Migration scripts are located in the `migrations/` directory.
- Each migration script is versioned and should be run in order.
- Example: `20251009161228-snake_to_camel.js` migrates legacy snake_case fields to camelCase.

### 3. Run Migrations
- Use your migration runner (e.g., `migrate-mongo` or a custom script) to apply migrations:
  ```sh
  npm run migrate up
  ```
- Review logs for any errors. If a migration fails, restore from backup and fix issues before retrying.

### 4. Migration Best Practices
- **Test migrations on a staging database first.**
- **Ensure all application code is updated to use the new field names and formats.**
- **After migration, verify data integrity and run application tests.**
- **Remove or archive legacy fields only after confirming all code and data are correct.**

### 5. Rollback (Down Migration)
- If you need to revert a migration, use the down migration script for that version:
  ```sh
  npm run migrate down
  ```
- Down migrations should safely copy camelCase fields back to snake_case only if the snake_case field does not already exist, and then remove the camelCase field if needed.
- Always verify data after rollback.

### 6. Example Migration Script Pattern
```js
// Up: snake_case to camelCase
await db.collection('Homework').updateMany(
  {},
  [
    { $set: { exerciseId: '$exercise_id' } },
    { $unset: ['exercise_id'] }
  ]
);
// Down: camelCase to snake_case
await db.collection('Homework').updateMany(
  {},
  [
    { $set: { exercise_id: '$exerciseId' } },
    { $unset: ['exerciseId'] }
  ]
);
```

### 7. Post-Migration Checklist
- [ ] All migrations applied successfully
- [ ] No legacy fields remain in collections
- [ ] Application passes all tests
- [ ] Backups are stored securely

---


### 8.  Roll back deployment
- ```fly releases --image```
- ```fly deploy -i registry....```
