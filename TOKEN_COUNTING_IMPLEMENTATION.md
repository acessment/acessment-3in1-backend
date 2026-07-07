# Token Counting System - Implementation Summary

## Overview
Implemented centralized token counting system that tracks actual axios API calls made to the generator service. Each API call consumes one token, with admin users exempt from token consumption.

## Architecture

### Components Created/Modified

#### 1. **tokenTrackingService.ts** (NEW)
Location: `src/services/tokenTrackingService.ts`

**Purpose**: Centralized service for incrementing user token counts

**Key Function**:
```typescript
incrementUserTokens(userId: string, tokenCount: number)
```

**Features**:
- Atomic database updates using `$inc` operator (prevents race conditions)
- Creates daily records (one GenerateRecord per user per day)
- Uses upsert to create record if doesn't exist
- Non-blocking (errors don't fail requests)
- Logs token increments for monitoring

#### 2. **generatorService.ts** (MODIFIED)
Location: `src/services/generatorService.ts`

**Changes**:
- Added token counter to `sendRequest()` function
- Increments `req.tokenCount` after each successful axios call
- Tracks actual API calls made (not endpoint calls)

**Implementation**:
```typescript
// Initialize counter if not exists
if (!(req as any).tokenCount) {
    (req as any).tokenCount = 0;
}
// Increment for each axios call
(req as any).tokenCount += 1;
```

#### 3. **tokenCountingMiddleware.ts** (NEW)
Location: `src/middlewares/tokenCountingMiddleware.ts`

**Purpose**: Post-processing middleware that counts tokens after successful responses

**Logic Flow**:
1. Intercepts `res.json()` to detect successful responses (2xx status)
2. Checks if user is ADMIN → skip token counting
3. Reads `req.tokenCount` set by generatorService
4. Calls `incrementUserTokens()` asynchronously
5. Logs token consumption

**Key Features**:
- Fire-and-forget pattern (doesn't delay response)
- Only counts on successful responses
- Admin users automatically exempt
- Non-intrusive error handling

#### 4. **generatorRouter.ts** (MODIFIED)
Location: `src/routers/generatorRouter.ts`

**Changes**:
- Added `tokenCountingMiddleware` import
- Applied middleware to ALL POST endpoints
- Middleware runs BEFORE validation (first in chain)

**Endpoints with Token Counting**:
- ✅ POST `/marking/v2` - 1 token
- ✅ POST `/pdf` - 1 token
- ✅ POST `/diy` - 1 token
- ✅ POST `/listening/audio` - 1 token
- ✅ POST `/grammar/exercise` - 1 token
- ✅ POST `/reading` - **2 tokens** (article + exercise)
- ✅ POST `/reading/exercise` - 1 token
- ✅ POST `/listening` - **3 tokens** (script + exercise + audio)
- ✅ POST `/listening/exercise` - 1 token
- ✅ POST `/listening/script` - 1 token
- ✅ POST `/reading/article` - 1 token
- ✅ POST `/clone` - 1 token
- ✅ POST `/explanation` - 1 token

**Endpoints WITHOUT Token Counting**:
- ❌ GET `/grammar/tenses` - No axios calls
- ❌ GET `/grammar/types` - No axios calls
- ❌ GET `/user/tokens` - Read-only endpoint

## Token Consumption Examples

### Single API Call Endpoints
```typescript
// User calls: POST /diy
generateDiyExercise() 
  → sendRequest() [1 axios call]
  → req.tokenCount = 1
  → Database: +1 token
```

### Multiple API Call Endpoints
```typescript
// User calls: POST /reading
generateReading()
  → generateReadingArticleHelper() [1 axios call]
  → generateReadingExerciseHelper() [1 axios call]
  → req.tokenCount = 2
  → Database: +2 tokens

// User calls: POST /listening
generateListening()
  → generateListeningScriptHelper() [1 axios call]
  → Promise.all([
      generateListeningExerciseHelper() [1 axios call]
      generateListeningAudioHelper() [1 axios call]
    ])
  → req.tokenCount = 3
  → Database: +3 tokens
```

### Admin User
```typescript
// Admin user calls: POST /reading
tokenCountingMiddleware detects ADMIN role
  → Skips incrementUserTokens()
  → Database: +0 tokens
  → Logs: "Admin user {id} - skipping token counting"
```

## Database Schema

### GenerateRecord Collection
```typescript
{
  userId: String (indexed)
  count: Number (token count for the day)
  createdAt: Date (start of day)
  updatedAt: Date (last token increment)
}
```

### Atomic Update Query
```typescript
GenerateRecord.findOneAndUpdate(
  { 
    userId, 
    createdAt: { $gte: startOfDay, $lt: endOfDay } 
  },
  { 
    $inc: { count: tokenCount },
    $setOnInsert: { userId, createdAt: now }
  },
  { upsert: true, new: true }
)
```

## Flow Diagram

```
User Request → tokenCountingMiddleware (setup)
            → generatorValidationMiddleware (check limits)
            → Controller
            → generatorService.sendRequest() [increments req.tokenCount]
            → (multiple axios calls possible)
            → Response Success (2xx)
            → tokenCountingMiddleware intercepts res.json()
            → Check if ADMIN? No
            → incrementUserTokens(userId, req.tokenCount)
            → Database atomic increment
            → Response sent to user
```

## Benefits

### ✅ Accurate Counting
- Counts actual API calls, not endpoint calls
- Reading generation = 2 tokens (not 1)
- Listening generation = 3 tokens (not 1)

### ✅ Admin Exemption
- Admin users don't consume tokens
- Automatic detection via role check
- No code duplication needed

### ✅ Centralized Logic
- Single source of truth for token counting
- Easy to maintain and modify
- Consistent across all endpoints

### ✅ Race Condition Safe
- Atomic MongoDB `$inc` operations
- Multiple concurrent requests safe
- No token count inconsistencies

### ✅ Non-Blocking
- Fire-and-forget token increment
- Doesn't delay user responses
- Errors don't affect user experience

### ✅ Observable
- Logs all token increments
- Easy to monitor and debug
- Clear audit trail

## Testing Scenarios

### Test 1: Regular User - Single Call
```bash
# User with 10 token limit makes DIY request
POST /api/generator/diy
Expected: 
- req.tokenCount = 1
- Database count incremented by 1
- Response successful
```

### Test 2: Regular User - Multiple Calls
```bash
# User with 10 token limit makes reading request
POST /api/generator/reading
Expected:
- req.tokenCount = 2 (article + exercise)
- Database count incremented by 2
- Response successful
```

### Test 3: Admin User
```bash
# Admin user makes any request
POST /api/generator/listening
Expected:
- req.tokenCount = 3
- Database count NOT incremented (admin exempt)
- Log: "Admin user - skipping token counting"
- Response successful
```

### Test 4: Token Limit Reached
```bash
# User has used 9/10 tokens, makes reading request
POST /api/generator/reading
Expected:
- generatorValidationMiddleware blocks (9 < 10 ✓)
- req.tokenCount = 2
- Database count = 11 (9 + 2)
- Response successful

# User makes another request
POST /api/generator/diy
Expected:
- generatorValidationMiddleware blocks (11 >= 10 ✗)
- 403 Forbidden response
- No token increment
```

### Test 5: GET Requests
```bash
# User makes GET request
GET /api/generator/grammar/tenses
Expected:
- No axios calls made
- req.tokenCount = undefined or 0
- No token increment
- Response successful
```

## Monitoring & Debugging

### Check User Token Usage
```typescript
// Query today's token count for user
GET /api/generator/user/tokens?date=2025-12-21
Response: {
  token: 7,           // Remaining tokens
  availableToken: 10, // Total limit
  lastUsedAt: "..."   // Last generation time
}
```

### Database Query
```javascript
// Check token count directly
db.GenerateRecord.find({
  userId: "user123",
  createdAt: { 
    $gte: ISODate("2025-12-21T00:00:00Z"),
    $lt: ISODate("2025-12-22T00:00:00Z")
  }
})
```

### Logs to Monitor
```
INFO: Response status code: 200
INFO: Incremented 2 tokens for user 6abc123...
INFO: User 6abc123... consumed 2 tokens
INFO: Admin user 6def456... - skipping token counting
ERROR: Error incrementing user tokens: [error details]
```

## Future Enhancements

1. **Analytics Dashboard**
   - Track token usage patterns
   - Identify popular endpoints
   - Monitor subscription upgrade triggers

2. **Token Refunds**
   - Refund tokens on API failures
   - Partial refunds for incomplete operations

3. **Rate Limiting**
   - Per-minute limits in addition to daily
   - Burst allowance for premium users

4. **Webhook Notifications**
   - Alert users when approaching limits
   - Daily usage reports

5. **Token Marketplace**
   - Purchase additional tokens
   - Token gifting between users
