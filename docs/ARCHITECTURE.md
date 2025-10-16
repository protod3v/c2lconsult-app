# C2L Consult - Architecture Documentation

## System Overview

C2L Consult is a multi-service data transformation platform designed to convert POS (Point of Sale) exports from various systems into structured, AI-normalized datasets. The platform emphasizes human-in-the-loop validation, intelligent caching, and lightweight frontend architecture.

## Technology Stack

### Frontend Layer

#### Primary Frontend: TEA Stack
- **Eleventy (11ty)**: Static site generator for fast page builds
- **Alpine.js**: Lightweight reactive framework (~15KB)
- **Tailwind CSS v4**: Utility-first styling
- **DaisyUI**: Pre-built component library
- **Vite**: Fast development server and build tool
- **Twig**: Templating engine for Eleventy

**Key Benefits:**
- Minimal JavaScript payload (Alpine.js vs React)
- Fast build times with static site generation
- Serverless function support for API proxying
- Edge deployment via Cloudflare Pages for global performance
- SEO-friendly pre-rendered HTML

#### Legacy Frontend (frontend_old/)
- React 18 + TypeScript
- Maintained for backward compatibility
- Can be deprecated once TEA stack is fully adopted

### Backend Layer

#### ElysiaJS API (TypeScript)
- **Runtime**: Bun (fast JavaScript runtime)
- **Framework**: ElysiaJS (high-performance HTTP framework)
- **Purpose**: Data queries, statistics, graph endpoints
- **Database**: PostgreSQL with postgres.js driver

**Key Responsibilities:**
- Query structured data from PostgreSQL
- Calculate dashboard statistics
- Generate graph/chart data
- Serve recent uploads and processing status
- Mock data fallback for demos

#### Python Service (FastAPI)
- **Framework**: FastAPI with uvicorn
- **Purpose**: Excel parsing and AI normalization
- **Libraries**:
  - pandas: Excel file manipulation
  - openpyxl: Excel format support
  - OpenRouter SDK: LLM API integration
  - sentence-transformers: Vector embeddings

**Key Responsibilities:**
- Parse Excel files from multiple POS formats
- Extract sales data with flexible column mapping
- Normalize product names using DeepSeek LLM
- Cache results in SQLite for cost optimization
- Provide confidence scores for AI suggestions

### Data Layer

#### PostgreSQL (Production)
- **Provider**: DigitalOcean Managed PostgreSQL
- **Extensions**: pgvector for similarity search
- **Schema**: 
  - `clients`: Business entities
  - `locations`: Physical store locations
  - `products`: Normalized product catalog
  - `sales`: Transaction records
  - `ingests`: Upload tracking and metadata
  - `normalization_queue`: Review queue for AI suggestions

**Features:**
- Vector similarity search for product matching
- SSL-enforced connections in production
- Automated daily backups

#### SQLite (Confidence Cache)
- **Location**: Python service local storage
- **Purpose**: Cache LLM normalization results
- **Structure**:
  - `cache_key`: Hash of input + context
  - `normalized_name`: Cached result
  - `confidence`: Confidence score (0-1)
  - `timestamp`: Cache entry creation time

**Benefits:**
- Reduces OpenRouter API calls by ~70-80%
- Fast lookups for repeated product names
- Persistent across service restarts

## Data Flow Architecture

### 1. Excel Upload Flow

```
User (Frontend) 
    ↓ [Drag & Drop Excel]
Serverless Function (frontend/functions/)
    ↓ [Multipart Upload]
Python Service (/api/parse-excel)
    ↓ [pandas parsing]
Extract: Date, Location, Product, Quantity, Price
    ↓ [Validate & Transform]
Save to PostgreSQL (ingests table)
    ↓
Return: ingest_id, row_count, status
```

### 2. Product Normalization Flow

```
Python Service (receives raw product name)
    ↓
Check SQLite Cache
    ├─ Hit: Return cached result
    └─ Miss:
        ↓
        Call OpenRouter API (DeepSeek)
        ↓ [Prompt engineering with context]
        Receive: normalized_name, confidence, reasoning
        ↓
        Save to SQLite Cache
        ↓
        Return result
```

### 3. Human Review Flow

```
Frontend (/data-review/)
    ↓ [Fetch pending reviews]
ElysiaJS Backend (/api/review/pending)
    ↓ [Query normalization_queue]
PostgreSQL (confidence < threshold OR flagged)
    ↓ [Return items]
Frontend displays suggestions
    ↓
User: Approve / Reject / Edit
    ↓ [POST decision]
Update products table with validated name
Mark review as complete
```

### 4. Analytics Flow

```
Frontend (/analytics/)
    ↓ [Request graph data]
ElysiaJS Backend (/api/graph?type=sales&period=monthly)
    ↓ [SQL aggregation queries]
PostgreSQL (JOIN sales, products, locations, clients)
    ↓ [Group by date/location/product]
Calculate: totals, averages, trends
    ↓ [Return JSON]
Frontend (Alpine.js renders with Chart.js or similar)
```

## Service Communication

### Frontend → Backend
- **Method**: Cloudflare Pages Functions acting as API proxies
- **Auth**: API keys in environment variables
- **CORS**: Configured for frontend domain
- **Format**: JSON requests and responses

### Backend → Python Service
- **Method**: HTTP REST calls
- **URL**: Environment variable `PYTHON_SERVICE_URL`
- **Fallback**: Mock data if service unavailable
- **Timeout**: 30 seconds for LLM calls

### Services → Database
- **PostgreSQL**: Connection pooling with SSL
- **Connection String**: Environment variable `DATABASE_URL`
- **Migrations**: Manual SQL scripts in `database/init/`
- **ORM**: None (raw SQL for performance)

## Deployment Architecture

### Local Development (Docker Compose)

```yaml
services:
  frontend:    localhost:8080   (Eleventy dev server)
  backend:     localhost:3000   (Bun + ElysiaJS)
  python:      localhost:8000   (FastAPI + uvicorn)
  postgres:    localhost:5432   (PostgreSQL 15)
```

### Production (Cloudflare Pages + DigitalOcean App Platform)

```
┌──────────────────────────────────────┐
│  Cloudflare Pages                     │
│  ├─ Static assets (Eleventy build)    │
│  └─ Functions/ (edge proxies)         │
└───────────────┬──────────────────────┘
                │ HTTPS (API calls)
┌───────────────▼──────────────────────┐
│  DigitalOcean App Platform            │
│  ├─ elysia-backend (Bun service)      │
│  └─ python-backend (FastAPI service)  │
└───────────────┬──────────────────────┘
                │ Private network
┌───────────────▼──────────────────────┐
│  Managed PostgreSQL (pgvector)        │
│  └─ SSL-enforced connections          │
└───────────────────────────────────────┘
```

**Deployment Configuration:**
- Frontend deployed via Cloudflare Pages using `wrangler pages deploy`.
- Backend services defined in `do-app.yaml` and updated with `doctl apps update`.
- GitHub Actions workflow (`deploy.yml`) coordinates both deployments on pushes to `main`.
- Environment variables managed in Cloudflare (edge functions) and DigitalOcean (services).
- Automatic HTTPS certificates handled by Cloudflare and DigitalOcean respectively.

## Design Decisions

### Why Eleventy + Alpine.js?

1. **Performance**: Static site generation = faster initial load
2. **Simplicity**: Alpine.js is ~15KB vs React's ~40KB+
3. **SEO**: Pre-rendered HTML for better search indexing
4. **Serverless-friendly**: Static assets + lightweight functions

### Why Separate Python Service?

1. **Ecosystem**: pandas and transformers have no TypeScript equivalents
2. **Isolation**: LLM API calls can be slow; don't block main API
3. **Caching**: SQLite cache is simpler in Python
4. **Scalability**: Can scale Python service independently

### Why pgvector?

1. **Similarity Search**: Find similar products using embeddings
2. **Deduplication**: Detect variations of same product
3. **Performance**: Native PostgreSQL extension vs external vector DB

### Why SQLite Cache?

1. **Simplicity**: No separate service to manage
2. **Cost**: Reduces expensive LLM API calls
3. **Persistence**: Survives service restarts
4. **Speed**: Local file access is fast

## Security Considerations

### API Keys
- **Storage**: Environment variables (never in code)
- **Rotation**: Manual rotation via DigitalOcean console
- **Scope**: Minimal permissions (OpenRouter API key only needs inference)

### Database Security
- **Encryption**: SSL/TLS enforced in production
- **Authentication**: Strong passwords, no default credentials
- **Network**: DigitalOcean private network only
- **Backups**: Encrypted daily backups

### CORS Configuration
- **Origins**: Whitelist frontend domain only
- **Methods**: POST, GET, OPTIONS
- **Credentials**: Not included (API key in headers instead)

## Performance Optimizations

### Caching Strategy
1. **SQLite Cache**: Product normalization results (70-80% hit rate)
2. **Browser Cache**: Static assets with long cache headers
3. **Database Indexes**: On frequently queried columns
4. **Connection Pooling**: Reuse database connections

### Query Optimization
1. **Aggregations**: Pre-calculate statistics in database
2. **Pagination**: Limit query results with offset/limit
3. **Joins**: Optimize with proper indexes
4. **Mock Fallback**: Return mocked data if queries timeout

## Scalability Considerations

### Current Limits
- **Concurrent Users**: ~50 (DigitalOcean basic instances)
- **Uploads/Hour**: ~100 Excel files
- **LLM Calls/Minute**: OpenRouter rate limits
- **Database Size**: 1GB (can upgrade)

### Scaling Options
1. **Horizontal**: Add more App Platform instances
2. **Database**: Upgrade to larger PostgreSQL plan
3. **Caching**: Add Redis for shared cache
4. **CDN**: CloudFlare for static asset delivery
5. **Queue**: Add job queue for batch processing

## Monitoring & Observability

### Health Checks
- `/health` endpoint on each service
- Automatic restart if unhealthy
- Database connection validation

### Logging
- Structured JSON logs with timestamps
- Request IDs for tracing
- Error tracking for LLM failures
- Upload status tracking

### Metrics (Future)
- LLM API usage and costs
- Cache hit rate percentage
- Upload success/failure rates
- Query performance timings

## Future Enhancements

### Planned Features
1. **Real-time Processing**: WebSocket updates for long uploads
2. **Batch Operations**: Process multiple files at once
3. **Advanced Analytics**: More chart types and filters
4. **Export**: Download normalized data as CSV/Excel
5. **API Access**: Public API for third-party integrations

### Technical Debt
1. **Deprecate frontend_old/**: Complete migration to TEA stack
2. **Add Tests**: Unit and integration tests for all services
3. **CI/CD Pipeline**: Automated testing before deployment
4. **Type Safety**: Add TypeScript to serverless functions
5. **Database Migrations**: Tool for versioned schema changes

---

**Last Updated**: October 2024  
**Version**: 1.0  
**Maintainer**: C2L Consult Team
