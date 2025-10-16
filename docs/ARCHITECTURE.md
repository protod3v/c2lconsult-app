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
  - pandas: Excel file manipulation (v2.2.0)
  - openpyxl: Excel format support (v3.1.2)
  - openai: OpenAI-compatible client for OpenRouter (v1.12.0)
  - sentence-transformers: Installed for future embedding workflows (v2.7.0)
  - torch: ML framework support for embeddings (v2.5.1)
  - pgvector: Python client for Postgres vector operations (v0.2.0)

**Key Responsibilities:**
- Parse Excel files from multiple POS formats (.xlsx, .xls)
- Extract sales data with flexible column mapping and schema detection
- Normalize product names using DeepSeek LLM via OpenRouter API
- Cache results in SQLite for cost optimization (~70-80% hit rate)
- Provide confidence scores (0.0-1.0) for AI suggestions
- Support batch processing (max 100 items per batch)
- Surface low-confidence suggestions (< 0.7) for human review workflows
- Expose cache statistics and pending suggestions APIs
- Lay groundwork for embedding-based similarity (future expansion)

### Data Layer

#### PostgreSQL (Production)
- **Provider**: DigitalOcean Managed PostgreSQL
- **Version**: PostgreSQL 15
- **Extensions**: 
  - `pgvector`: Vector embeddings and similarity search
  - `uuid-ossp`: UUID generation
  - `pg_trgm`: Full-text search and trigram matching

**Schema Tables:**

1. **clients**: Business entities
   - Fields: client_id (UUID PK), name, description, contact info
   - Purpose: Multi-tenant client management

2. **locations**: Physical store locations
   - Fields: location_id (UUID PK), client_id (FK), name, address, pos_system, coordinates
   - Purpose: Track store locations and POS system types

3. **suppliers**: Product suppliers
   - Fields: supplier_id (UUID PK), name, contact info
   - Purpose: Track product sources

4. **products**: Normalized product catalog
   - Fields: product_id (UUID PK), canonical_name, original_names (array), category, supplier_id (FK), embedding (vector 1536)
   - Purpose: Master product catalog with AI-normalized names
   - Special: Vector embeddings for similarity matching

5. **sales**: Transaction headers
   - Fields: sale_id (UUID PK), location_id (FK), transaction_ts, check_number, guest_count, total_amount
   - Purpose: Transaction-level data

6. **sale_items**: Line items
   - Fields: sale_item_id (UUID PK), sale_id (FK), product_id (FK), qty, unit_price, total_price
   - Purpose: Individual items within transactions

7. **raw_ingest**: Staging for uploaded files
   - Fields: ingest_id (UUID PK), source_file, sheet_name, row_number, raw_data (JSONB), processed, needs_review
   - Purpose: Raw upload storage before normalization

8. **normalization_cache**: AI normalization cache
   - Fields: cache_id (UUID PK), original_string, original_hash (computed), canonical_product_id (FK), confidence_score, metadata (JSONB)
   - Purpose: Cache LLM results, linked to product catalog

9. **normalization_suggestions**: Human review queue
   - Fields: suggestion_id (UUID PK), raw_ingest_id (FK), field_name, original_value, suggested_value, confidence_score, approved, approved_by
   - Purpose: Track AI suggestions awaiting human approval

**Features:**
- Vector similarity search using IVFFlat index (100 lists)
- Indexed on canonical_name, category, transaction_ts, processed status
- SSL-enforced connections in production
- Automated daily backups
- Generated columns for hash computation

#### SQLite (Confidence Cache)
- **Location**: `/python/normalization_cache.db` (mounted in container)
- **Purpose**: Cache LLM normalization results to reduce API usage
- **Structure**:
  - `original_hash`: MD5 hash of lower-cased original string (PK)
  - `original_string`: Raw product string
  - `canonical_name`: Normalized name returned by LLM
  - `category`: LLM-inferred category label
  - `confidence_score`: Float confidence (0.0 - 1.0)
  - `metadata`: JSON blob with additional context or errors
  - `last_seen`: Timestamp of last cache hit

**Benefits:**
- Reduces OpenRouter API calls by ~70-80%
- Fast lookups for repeated product names
- Persistent across service restarts (file on disk)
- Enables reporting endpoints for cache stats
- Separates Python-side caching from PostgreSQL history

## Data Flow Architecture

### 1. Excel Upload Flow

```
User (Frontend UI)
    ↓ [Drag & Drop Excel]
Serverless Function (frontend/functions/api/upload)
    ↓ [Multipart POST]
Elysia Backend (/upload/excel)
    ↓ [Save file → ../python/data/uploads]
PostgreSQL (raw_ingest row + raw_data JSON)
    ↓ [Async call]
Python Service (/api/parse-excel)
    ↓ [pandas parsing + schema detection]
Update raw_ingest (processed flag, needs_review, parsed payload)
    ↓
Return to Frontend: ingestId, filename, status
```

### 2. Product Normalization Flow

```
Python Service (/api/analyze-product or /api/batch-analyze)
    ↓ [Receives: original_string, optional context]
Hash input (MD5 of lowercased string)
    ↓
Check SQLite Cache (normalization_cache table)
    ├─ Hit: Return cached result (update last_seen)
    └─ Miss:
        ↓
        Call OpenRouter API (DeepSeek Chat model)
        ↓ [System: "helpful assistant", User: prompt with formatting]
        Receive JSON: {canonical_name, category, confidence_score, metadata}
        ↓
        Save to SQLite Cache (original_hash PK)
        ↓
        Return result to caller
            ↓
            If confidence < 0.7: Surface via `/api/pending-suggestions` (currently sourced from SQLite; planned sync to PostgreSQL `normalization_suggestions`)
            If confidence ≥ 0.8: Result immediately reusable from cache (automatic product updates planned)
```

### 3. Human Review Flow

```
Frontend (/data-review/ or similar)
    ↓ [Fetch pending reviews]
ElysiaJS Backend (/process/suggestions/review?limit=50) OR Python Service (/api/pending-suggestions)
    ↓ [Query normalization_suggestions (PostgreSQL) or low-confidence SQLite cache entries]
Return items (confidence < 0.7 OR manually flagged)
    ↓ [Display to user]
Frontend displays original string, AI suggestion, confidence
    ↓
User: Approve / Reject / Edit
    ↓ [POST to /process/suggestions/:id/review]
ElysiaJS updates normalization_suggestions (approved=true/false, approved_by, approved_at)
    ↓ [Trigger product update job]
Update products table with validated name (future automation)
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
- **Method**: Serverless functions as proxies (in `frontend/functions/api/`)
- **Auth**: API keys in environment variables
- **CORS**: Configured for frontend domain
- **Format**: JSON requests and responses
- **Endpoints**: Upload proxy, stats proxy, list uploads

### Backend → Python Service
- **Method**: HTTP REST calls
- **URL**: Environment variable `PYTHON_SERVICE_URL` (typically http://python-backend:8000)
- **Fallback**: Mock data if service unavailable
- **Timeout**: 30 seconds for LLM calls
- **Integration**: Backend calls Python for Excel parsing and AI normalization

### Services → Database
- **PostgreSQL**: Connection pooling with SSL
- **Driver**: `postgres.js` for TypeScript backend, `psycopg2-binary` for Python
- **Connection String**: Environment variable `DATABASE_URL`
- **Pool Configuration**: Max 10 connections, 30s idle timeout
- **Migrations**: Manual SQL scripts in `database/init/` (auto-run on container startup)
- **ORM**: None (raw SQL for performance and flexibility)

### Key API Endpoints

#### ElysiaJS Backend (Port 8081)
- `GET /` - API root
- `GET /health` - Health check with database stats
- `POST /upload/excel` - Upload Excel file, store in DB, trigger Python parsing
- `GET /upload/status/:ingestId` - Check upload status
- `GET /upload/list` - List all uploads (last 100)
- `DELETE /upload/:ingestId` - Delete upload record
- `GET /data/clients` - List all clients
- `GET /data/clients/:clientId/locations` - Get locations for client
- `GET /data/products?category=X&search=Y` - List products with optional filtering
- `GET /data/sales?locationId=X&startDate=Y&endDate=Z` - Query sales with filters
- `GET /data/sales/:saleId/items` - Get line items for a sale
- `GET /data/stats/sales-summary` - Sales aggregate statistics
- `POST /process/trigger/:ingestId` - Manually trigger processing
- `GET /process/status/:ingestId` - Get processing status
- `GET /process/suggestions/review?limit=50&offset=0` - Get pending AI suggestions
- `POST /process/suggestions/:suggestionId/review` - Approve/reject suggestions
- `GET /process/stats` - Processing statistics (uploads, suggestions, approval rates)
- `GET /graph?type=sales&period=monthly` - Graph data endpoints
- `GET /stats/dashboard` - Dashboard statistics

#### Python Service (Port 8000)
- `GET /` - Service info
- `GET /health` - Health check with component status
- `POST /api/parse-excel` - Upload and parse Excel file
- `POST /api/analyze-product` - Single product normalization
- `POST /api/batch-analyze` - Batch product normalization
- `POST /api/process-excel-sample` - Schema detection from sample data
- `GET /api/cache-stats` - SQLite cache statistics
- `GET /api/pending-suggestions` - Low-confidence normalizations

## Deployment Architecture

### Local Development (Docker Compose)

```yaml
services:
  frontend:    localhost:3000   (Eleventy dev server + Vite)
  backend:     localhost:8080   (Bun + ElysiaJS, port 8081 in production)
  python:      localhost:8000   (FastAPI + uvicorn)
  postgres:    localhost:5432   (PostgreSQL 15 with pgvector)
  pgadmin:     localhost:5050   (Database admin UI)
```

**Docker Compose Features:**
- Network isolation via `c2l_network` bridge network
- Volume mounts for live development (hot reload)
- Automatic initialization scripts (`database/init/*.sql`)
- Environment variables for local connections
- PgAdmin for visual database management

### Production (DigitalOcean App Platform)

```
┌─────────────────────────────────────┐
│  App Platform                       │
│  ├─ frontend (Static Site)          │
│  │  └─ functions/ (Serverless)      │
│  ├─ backend (Bun service)           │
│  └─ python (Python service)         │
└─────────────────────────────────────┘
         ↓ (Private Network)
┌─────────────────────────────────────┐
│  Managed PostgreSQL                 │
│  └─ SSL-enforced connections        │
└─────────────────────────────────────┘
```

**Deployment Configuration:**
- Defined in `do-app.yaml`
- GitHub integration for automatic deployments
- Environment variables managed via console
- Health checks on all services
- Automatic HTTPS certificates

## AI/LLM Integration

### OpenRouter Configuration
- **Provider**: OpenRouter (https://openrouter.ai)
- **Model**: DeepSeek Chat (deepseek/deepseek-chat)
- **Response Format**: JSON object mode for structured outputs
- **Client**: OpenAI-compatible Python SDK configured with OpenRouter base URL

### Normalization Workflow

1. **Check Cache First**
   - Hash the original product string (MD5 of lowercased text)
   - Query SQLite cache for existing normalization
   - Return cached result if found (70-80% hit rate)

2. **LLM API Call** (if cache miss)
   - Construct prompt with product string and optional context
   - Request structured JSON with: canonical_name, category, confidence_score, metadata
   - System prompt: "You are a helpful assistant that normalizes product names."
   - User prompt: Includes product name and formatting instructions

3. **Store Result**
   - Save LLM response to SQLite cache
   - Update last_seen timestamp on cache hits
   - Store metadata including any LLM errors

4. **Confidence-Based Routing**
   - High confidence (>= 0.8): Returned to caller and stored in cache for reuse (backend automation TBD)
   - Medium confidence (0.7 - 0.8): Flagged for optional human review depending on business rules
   - Low confidence (< 0.7): Exposed via `/api/pending-suggestions` for manual triage
   - PostgreSQL `normalization_suggestions` table is designed to persist review queues once full integration is deployed

### Batch Processing
- Maximum batch size: 100 items (configurable via MAX_BATCH_SIZE env var)
- Sequential processing with cache checks for each item
- Reduces API calls by checking cache before every LLM request
- Returns array of results maintaining input order

### Error Handling
- LLM API failures return original string with confidence 0.1
- Metadata field stores error details for debugging
- Graceful degradation: system continues with unprocessed data
- Timeout handling: 30-second default for API calls

### Cost Optimization
- SQLite cache reduces API calls by ~70-80%
- Batch processing reduces overhead
- Cache persists across service restarts
- Monitor usage via /api/cache-stats endpoint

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

## Environment Variables

### Shared Variables
- `DATABASE_URL`: PostgreSQL connection string (all backend services)
  - Format: `postgresql://user:pass@host:port/dbname`
  - SSL mode automatically detected from connection string

### Frontend (Eleventy)
- `VITE_API_URL`: URL of ElysiaJS backend (e.g., http://localhost:8080)
- `VITE_PYTHON_API_URL`: URL of Python service (e.g., http://localhost:8000)
- `NODE_ENV`: Development or production mode

### ElysiaJS Backend
- `PORT`: Server port (default: 8081)
- `DATABASE_URL`: PostgreSQL connection
- `OPENROUTER_API_KEY`: API key for OpenRouter (if backend calls LLM directly)

### Python Service
- `PYTHON_API_HOST`: Bind address (default: 0.0.0.0)
- `PYTHON_API_PORT`: Server port (default: 8000)
- `DATABASE_URL`: PostgreSQL connection
- `OPENROUTER_API_KEY`: API key for OpenRouter/DeepSeek
- `OPENROUTER_API_ENDPOINT`: Base URL (default: https://openrouter.ai/api/v1)
- `DEEPSEEK_API_KEY`: Alternative/legacy key name
- `DEEPSEEK_API_ENDPOINT`: Alternative/legacy endpoint name
- `MAX_BATCH_SIZE`: Maximum batch processing size (default: 100)
- `DEBUG`: Enable debug mode for hot reload (default: false)
- `LOG_FILE`: Log output path (default: logs/app.log)
- `LOG_LEVEL`: Logging verbosity (default: info)
- `CORS_ALLOWED_ORIGINS`: Comma-separated list of allowed origins

### Docker Compose Overrides
- Variables in `docker-compose.yml` for local development
- Passwords, connection strings use defaults for local dev
- Production uses DigitalOcean environment variable management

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
5. **Database Migrations**: Tool for versioned schema changes (e.g., Flyway, Liquibase)
6. **Vector Embeddings**: Full implementation with sentence-transformers
7. **Logging Centralization**: Aggregate logs from all services
8. **API Documentation**: OpenAPI/Swagger specs for all endpoints

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                           Frontend Layer                            │
│  ┌────────────────┐              ┌──────────────────────┐          │
│  │  Eleventy +    │              │   frontend_old/      │          │
│  │  Alpine.js     │◄─────────────│   (React, Legacy)    │          │
│  │  (TEA Stack)   │  Migrating   │                      │          │
│  └────────┬───────┘              └──────────────────────┘          │
│           │                                                          │
│           │ Serverless Functions (frontend/functions/api/)          │
│           ├──────────────────┬──────────────────┐                   │
└───────────┼──────────────────┼──────────────────┼───────────────────┘
            │                  │                  │
            ▼                  ▼                  ▼
┌───────────────────┐  ┌──────────────────┐  ┌──────────────────┐
│  Elysia Backend   │  │  Python Service  │  │  Static Assets   │
│  (Bun + TypeScript│  │  (FastAPI)       │  │  (CDN/S3)        │
│  Port 8081)       │◄─┤  Port 8000       │  │                  │
└────┬──────────────┘  └────┬─────────────┘  └──────────────────┘
     │                      │
     │  - Query data        │  - Parse Excel
     │  - Stats & graphs    │  - AI normalization
     │  - Review workflow   │  - SQLite cache
     │                      │  - OpenRouter LLM
     │                      │
     ├──────────────────────┴──────────────────────┐
     │                                              │
     ▼                                              ▼
┌──────────────────────────────┐     ┌────────────────────────────┐
│   PostgreSQL (Port 5432)     │     │  SQLite                    │
│   - pgvector extension       │     │  - normalization_cache.db  │
│   - Schema: clients,         │     │  - Fast LLM cache          │
│     locations, products,     │     │  - Persistent file         │
│     sales, normalization_*   │     └────────────────────────────┘
│   - Vector similarity search │
│   - DigitalOcean Managed DB  │
└──────────────────────────────┘

External Integrations:
  └─► OpenRouter API (https://openrouter.ai)
       └─► DeepSeek Chat Model
            - Product name normalization
            - Confidence scoring
            - JSON structured responses
```

## Key Data Flows

### Complete Ingestion Pipeline
1. **User uploads Excel** → Frontend UI
2. **Serverless function proxies** → ElysiaJS /upload/excel
3. **Backend saves file** → Filesystem & PostgreSQL raw_ingest
4. **Backend calls Python** → /api/parse-excel
5. **Python parses with pandas** → Extract columns, detect schema
6. **For each product name** → Call /api/analyze-product (single) or /api/batch-analyze
7. **Check SQLite cache** → Return cached or call LLM
8. **LLM normalization** → DeepSeek via OpenRouter
9. **Store in cache** → SQLite normalization_cache
10. **Low confidence items** → Flagged for review via `/api/pending-suggestions` (future: persist to PostgreSQL `normalization_suggestions`)
11. **Update raw_ingest** → Mark processed, store parsed payload for auditing
12. **User reviews suggestions** → Frontend review UI consuming Python or Elysia review endpoints
13. **Approve/reject via API** → ElysiaJS /process/suggestions/:id/review (once `normalization_suggestions` populated)
14. **Update products table** → Planned automation to apply approved normalizations & refresh caches
15. **Analytics available** → Dashboard shows normalized data once processed

## Repository Structure

```
c2l-consult/
├── backend/                    # ElysiaJS TypeScript API
│   ├── src/
│   │   ├── index.ts           # Main Elysia app entry point
│   │   ├── routes/            # API route handlers
│   │   │   ├── data.ts        # Client/location/product/sales queries
│   │   │   ├── upload.ts      # Excel file upload handling
│   │   │   ├── process.ts     # Processing triggers and review workflow
│   │   │   ├── graph.ts       # Chart/graph data endpoints
│   │   │   └── stats.ts       # Dashboard statistics
│   │   └── utils/
│   │       ├── db.ts          # PostgreSQL client & types
│   │       └── mockDb.ts      # Mock data fallback
│   ├── package.json
│   ├── tsconfig.json
│   └── Dockerfile
│
├── python/                     # FastAPI Python service
│   ├── main.py                 # FastAPI app entry point
│   ├── excel_parser/
│   │   └── main.py             # ExcelParser class (pandas logic)
│   ├── llm_analyzer/
│   │   └── main.py             # LLMAnalyzer class (OpenRouter client)
│   ├── init_db.py              # SQLite cache initialization
│   ├── requirements.txt
│   ├── Dockerfile
│   └── normalization_cache.db  # SQLite file (created at runtime)
│
├── frontend/                   # Primary TEA Stack frontend
│   ├── src/
│   │   ├── _includes/          # Eleventy layout templates (Twig)
│   │   ├── css/                # Tailwind CSS source
│   │   ├── js/                 # Alpine.js components
│   │   └── pages/              # Static page content
│   ├── functions/              # Serverless API proxies
│   │   └── api/
│   │       ├── upload.js       # Proxy to backend upload
│   │       └── stats/          # Proxy to backend stats
│   ├── .eleventy.js            # Eleventy configuration
│   ├── vite.config.js          # Vite build config
│   ├── tailwind.config.js      # Tailwind CSS config
│   └── package.json
│
├── frontend_old/               # Legacy React frontend (deprecated)
│   └── ...                     # React + TypeScript + Vite
│
├── database/                   # PostgreSQL initialization scripts
│   └── init/
│       ├── 01_extensions.sql   # Enable pgvector, UUID, pg_trgm
│       └── 02_schema.sql       # Create tables, indexes
│
├── deploy/                     # Deployment utilities and scripts
├── docs/
│   └── ARCHITECTURE.md         # This file
│
├── docker-compose.yml          # Local development orchestration
├── do-app.yaml                 # DigitalOcean App Platform spec
├── .gitignore
├── README.md                   # User-facing project README
└── plan.md                     # Development roadmap
```

## Glossary

- **TEA Stack**: Twig (Eleventy templating) + Eleventy + Alpine.js
- **pgvector**: PostgreSQL extension for vector similarity search
- **OpenRouter**: LLM API aggregator providing access to multiple models
- **DeepSeek**: Large language model for text understanding and generation
- **IVFFlat**: Inverted File Flat index for approximate nearest neighbor search
- **Normalization**: Process of standardizing product names (e.g., "Coke 12oz" → "Coca-Cola 12oz Can")
- **Confidence Score**: Float 0.0-1.0 indicating LLM certainty in normalization
- **Human-in-the-Loop**: Workflow requiring user validation for low-confidence AI decisions
- **Ingest**: The process of uploading and parsing external data files

---

**Last Updated**: October 16, 2024  
**Version**: 1.1  
**Maintainer**: C2L Consult Team  
**Documentation**: See `/docs/` for additional technical documentation
