# Performance Issues & Fixes for Homework APIs

## Identified Problems

### 1. **Memory Leak from S3 URL Generation** 
`getUserHomeworkList` loads thumbnails sequentially in a loop - very slow under load.

### 2. **Unbounded Queries**
`getUserHomeworkList` fetches ALL homework without pagination.

### 3. **Missing Request Timeouts**
No global timeout means hanging requests consume resources indefinitely.

### 4. **No Connection Pool Monitoring**
Can't track when pool is exhausted.

### 5. **Session Management Issues**
Some error paths might not properly end sessions.

## Recommended Fixes

### Immediate Fixes (High Priority)

#### 1. Add Request Timeout Middleware
```typescript
// Add to src/middlewares/timeoutMiddleware.ts
import type { Request, Response, NextFunction } from 'express';

export const timeoutMiddleware = (timeoutMs: number = 30000) => {
    return (req: Request, res: Response, next: NextFunction) => {
        const timeout = setTimeout(() => {
            if (!res.headersSent) {
                res.status(408).json({ 
                    error: 'Request Timeout',
                    message: 'Request took too long to process' 
                });
            }
        }, timeoutMs);

        res.on('finish', () => clearTimeout(timeout));
        res.on('close', () => clearTimeout(timeout));
        
        next();
    };
};

// Add to app.ts:
app.use(timeoutMiddleware(30000)); // 30 second timeout
```

#### 2. Fix getUserHomeworkList - Add Pagination & Parallel Loading
```typescript
export const getUserHomeworkList = async (req: Request, res: Response) => {
    try {
        const institutionId = req.currentUser?.institutionId as InstEnum;
        const connection = await MongoConnectionManager.getInstance().getConnection();
        const { Homework, User } = getModels(connection);

        const userId = req.currentUser?.userId;
        if (!userId) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        
        const { 
            startDate = "", 
            expiryDate = "",
            page = 0,
            limit = 50 
        } = req.query as any;

        // Check subscription
        const subscription = await User.findById(userId).select('subscriptions').lean();
        const isSubscripted3In1 = subscription?.subscriptions?.some(
            (sub) =>
                sub.productIds.includes(config.threeInOnePlanId) &&
                (sub.status === PaymentStatusEnum.ACTIVE ||
                    sub.status === PaymentStatusEnum.TRIALING ||
                    sub.status === PaymentStatusEnum.WTS_PAID)
        ) ?? false;

        const filter = buildHomeworkMatchFilter({
            userId: String(userId),
            startDate,
            expiryDate,
            isSubscripted3In1,
        });

        // Add pagination
        const skip = Number(page) * Number(limit);
        const homeworks = await Homework.find(filter)
            .skip(skip)
            .limit(Number(limit))
            .lean(); // Use lean() for better performance

        // Load thumbnails in parallel
        const userHomeworkDtoList = await Promise.all(
            homeworks.map(async (homework) => {
                const thumbnailSrc = await getFileUrl(
                    config.EXERCISE_THUMBNAIL_BASE_PATH + homework.exerciseId + ".png",
                    institutionId
                );
                return {
                    id: homework._id,
                    title: homework.title,
                    submissionStatus: homework.isDemoHomework
                        ? getHomeworkSubmissionStatus(homework)
                        : HomeworkSubmissionStatus.Pending,
                    thumbnailSrc,
                };
            })
        );

        res.status(200).json({
            data: userHomeworkDtoList,
            page: Number(page),
            limit: Number(limit),
            hasMore: userHomeworkDtoList.length === Number(limit)
        });
    } catch (error: any) {
        logger.error(`Error in getUserHomeworkList: ${error}`);
        res.status(500).json({ message: "Server error" });
    }
};
```

#### 3. Add Connection Pool Monitoring
```typescript
// Add to MongoConnectionManager.ts
private setupConnectionHandlers() {
    if (!this.connection) return;

    this.connection.on('connected', () => {
        logger.info('MongoDB connected');
    });

    this.connection.on('disconnected', () => {
        logger.warn('MongoDB disconnected');
    });

    this.connection.on('error', (err) => {
        logger.error(`MongoDB connection error: ${err}`);
    });

    // Monitor connection pool
    setInterval(() => {
        if (this.connection) {
            const poolStats = {
                readyState: this.connection.readyState,
                // Add pool stats if available
            };
            logger.debug(`MongoDB pool stats: ${JSON.stringify(poolStats)}`);
        }
    }, 60000); // Every minute
}
```

#### 4. Add Memory Monitoring Endpoint
```typescript
// Add to a health check endpoint
export const getHealthStats = async (req: Request, res: Response) => {
    const memUsage = process.memoryUsage();
    const connection = await MongoConnectionManager.getInstance().getConnection();
    
    res.json({
        memory: {
            heapUsed: `${Math.round(memUsage.heapUsed / 1024 / 1024)}MB`,
            heapTotal: `${Math.round(memUsage.heapTotal / 1024 / 1024)}MB`,
            external: `${Math.round(memUsage.external / 1024 / 1024)}MB`,
        },
        uptime: process.uptime(),
        database: {
            readyState: connection.readyState,
            name: connection.name,
        }
    });
};
```

### Medium Priority Fixes

#### 5. Add Caching for Thumbnail URLs
```typescript
// Simple in-memory cache
const thumbnailCache = new Map<string, { url: string, timestamp: number }>();
const CACHE_TTL = 3600000; // 1 hour

async function getCachedThumbnailUrl(exerciseId: string, institutionId: InstEnum): Promise<string> {
    const cacheKey = `${institutionId}:${exerciseId}`;
    const cached = thumbnailCache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
        return cached.url;
    }
    
    const url = await getFileUrl(
        config.EXERCISE_THUMBNAIL_BASE_PATH + exerciseId + ".png",
        institutionId
    );
    
    thumbnailCache.set(cacheKey, { url, timestamp: Date.now() });
    
    // Cleanup old entries
    if (thumbnailCache.size > 1000) {
        const oldestKey = thumbnailCache.keys().next().value;
        thumbnailCache.delete(oldestKey);
    }
    
    return url;
}
```

#### 6. Add Query Indexes
Ensure these indexes exist:
```javascript
// Homework collection
db.Homework.createIndex({ assignedStudentId: 1, startDate: 1, expiryDate: 1 })
db.Homework.createIndex({ assignedStudentId: 1, isDemoHomework: 1 })
db.Homework.createIndex({ exerciseId: 1 })
```

### Low Priority / Long-term

#### 7. Implement Response Caching
Use Redis or in-memory cache for frequently accessed homework lists.

#### 8. Database Read Replicas
Configure MongoDB read replicas for read-heavy operations.

#### 9. Horizontal Scaling
Increase Fly.io machine count during peak hours.

## Fly.io Specific Recommendations

### Update fly.toml
```toml
[http_service]
  internal_port = 8080
  force_https = true
  auto_stop_machines = 'suspend'  # Change from 'stop'
  auto_start_machines = true
  min_machines_running = 2  # Change from 1 for high availability
  processes = ['app']

[[vm]]
  memory = '2gb'  # Increase from 1gb
  cpu_kind = 'shared'
  cpus = 2  # Increase from 1

[checks]
  [checks.health]
    grace_period = "10s"
    interval = "30s"
    method = "GET"
    path = "/health"
    timeout = "5s"
```

### Add Health Check Endpoint
```typescript
app.get('/health', async (req, res) => {
    try {
        const connection = await MongoConnectionManager.getInstance().getConnection();
        if (connection.readyState !== 1) {
            return res.status(503).json({ status: 'unhealthy', reason: 'db_disconnected' });
        }
        res.json({ status: 'healthy', timestamp: new Date().toISOString() });
    } catch (error) {
        res.status(503).json({ status: 'unhealthy', error: String(error) });
    }
});
```

## Monitoring & Debugging

### Enable Better Logging
```typescript
// Add to homework endpoints
logger.info(`getUserHomeworkList called by user ${userId}, params: ${JSON.stringify(req.query)}`);
const startTime = Date.now();

// ... your code ...

logger.info(`getUserHomeworkList completed in ${Date.now() - startTime}ms`);
```

### Monitor Fly.io Metrics
```bash
fly logs --app acessment-express
fly status --app acessment-express
fly scale show --app acessment-express
```

## Summary

**Quick wins to implement NOW:**
1. Add pagination to `getUserHomeworkList` 
2. Use `Promise.all()` for parallel S3 URL loading
3. Add `.lean()` to queries that don't need Mongoose documents
4. Add request timeout middleware
5. Increase Fly.io memory from 1GB to 2GB
6. Set `min_machines_running = 2` for better availability

These changes should significantly reduce response times under load and prevent the memory buildup that requires restarts.
