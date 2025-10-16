# C2L Consult - Data Transformation Platform

## Overview

C2L Consult is an intelligent data transformation platform that converts fragmented Excel-based analytics into a structured, AI-powered system. The platform handles data ingestion from various POS systems, applies intelligent normalization using LLMs, and provides real-time insights for hospitality and retail businesses.

## Key Features

- **Intelligent Data Normalization**: Uses OpenRouter AI (DeepSeek model) for automatic product name standardization with confidence scoring
- **Multi-POS System Integration**: Supports Toast, Square, and other POS data sources with flexible Excel parsing
- **Excel File Parsing**: Automated extraction and transformation of Excel-based sales data with pandas
- **Interactive Dashboard**: Real-time overview of clients, locations, products, and sales metrics
- **Upload Management**: Drag-and-drop Excel file uploads with processing status tracking
- **Human-in-the-Loop Review**: Dedicated interface for validating AI-generated product name suggestions
- **Data Analytics**: Visual insights with charts, graphs, and data quality monitoring
- **Processing Pipeline**: Step-by-step data transformation workflow with progress tracking
- **Configuration Management**: Settings interface for AI parameters and system configuration
- **Cloud-Native Architecture**: Deployed on DigitalOcean App Platform with managed PostgreSQL

## Technology Stack

### Frontend (Primary - TEA Stack)
- **Eleventy** (11ty) - Static site generator for performant page builds
- **Alpine.js** - Lightweight reactive JavaScript framework
- **Tailwind CSS v4** - Utility-first CSS framework
- **DaisyUI** - Component library built on Tailwind
- **Vite** - Fast build tool and dev server
- **Twig** - Templating engine for Eleventy
- Lightweight serverless functions for API proxying

### Frontend (Legacy)
- React 18 with TypeScript (in `frontend_old/`)
- Vite for development
- Tailwind CSS for styling
- Maintained for backward compatibility

### Backend
- **Bun** runtime with **ElysiaJS** - TypeScript API server for data queries, processing stats, and graph endpoints
- **PostgreSQL with pgvector** - Vector search capabilities for product matching
- Can fall back to mocked data for demos

### Python Service
- **FastAPI** - Data processing and AI integration service
- **pandas** - Excel file parsing and data manipulation
- **OpenRouter API** with **DeepSeek LLM** - Product name normalization
- **SQLite** - Confidence cache for normalization results
- **Sentence Transformers** - Vector embeddings for similarity matching

### Infrastructure
- Cloudflare Pages for production frontend hosting and edge functions
- DigitalOcean App Platform for backend and data-processing services
- DigitalOcean Managed PostgreSQL for production database
- Docker Compose for local multi-service orchestration
- Environment-based configuration for seamless dev/prod switching

## Project Structure

```
c2lconsult/
├── frontend/              # TEA stack (Eleventy + Alpine + Tailwind + DaisyUI)
│   ├── src/              # Pages (dashboard, uploads, analytics, process, settings)
│   │   ├── _includes/    # Layout templates
│   │   ├── _scripts/     # Alpine.js components
│   │   └── _styles/      # Tailwind CSS utilities
│   ├── functions/        # Serverless functions for API proxying
│   └── .eleventy.js      # Eleventy configuration
├── frontend_old/         # Legacy React/TypeScript frontend
├── backend/              # Bun + ElysiaJS API server
│   └── src/              # TypeScript endpoints and database logic
├── python/               # FastAPI data processing & AI service
│   ├── main.py           # FastAPI app entry point
│   └── requirements.txt  # Python dependencies
├── database/             # PostgreSQL schema and migrations
│   └── init/             # SQL initialization scripts
├── deploy/               # Deployment scripts and configuration
├── docs/                 # Architecture and technical documentation
├── plan.md               # Local development plan (Neon database setup)
├── docker-compose.yml    # Multi-service local development
├── do-app.yaml           # DigitalOcean App Platform spec
└── README.md             # This file
```

## Deployment & CI/CD

The repository ships with an automated deployment workflow defined in `.github/workflows/deploy.yml`. The pipeline runs on pushes to `main` (and can be triggered manually) to publish the edge-rendered frontend to Cloudflare and roll out backend updates on DigitalOcean.

### Frontend (Cloudflare Pages)
- Builds are produced from `frontend/` and deployed via `wrangler pages deploy`.
- Pages Functions are sourced from `frontend/functions/` and proxy requests to the backend APIs.
- Required GitHub secrets: `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` (with Pages write access), and `CLOUDFLARE_PAGES_PROJECT_NAME`.
- Configure Cloudflare Pages environment variables so the functions know how to reach the APIs:
  - `BACKEND_API_BASE_URL` — public URL for the Elysia backend (e.g., the DigitalOcean App domain).
  - (Optional) `API_BASE_URL` — legacy fallback key the functions will also honour.

### Backend (DigitalOcean App Platform)
- The deployment spec lives in `do-app.yaml` (mirrored in `deploy/do-app.yaml`).
- The workflow validates the spec and calls `doctl apps update $DIGITALOCEAN_APP_ID --spec do-app.yaml`.
- Required GitHub secrets: `DIGITALOCEAN_ACCESS_TOKEN` and `DIGITALOCEAN_APP_ID`.
- The spec wires `PYTHON_SERVICE_URL` so the Bun API can call the Python service, and expects database/API secrets (`DATABASE_URL`, `OPENROUTER_API_KEY`, `DEEPSEEK_*`) to be provided in App Platform settings.

## Environment Setup

### Prerequisites
- **Node.js 18+** (use NVM for version management)
- **Bun** package manager for backend
- **npm** for frontend (TEA stack uses standard npm)
- **Python 3.10+** with pip
- **Docker and Docker Compose** for local multi-service development
- **PostgreSQL** (local or managed) with pgvector extension
- **DigitalOcean account** with API token (for production deployment)

### Local Development Setup

#### 1. Clone and Install Dependencies

```bash
# Clone repository
git clone <your-repo-url>
cd c2lconsult

# Frontend (TEA Stack: Eleventy + Alpine + Tailwind)
cd frontend
nvm use  # Switch to correct Node version
npm install

# Backend (Bun + ElysiaJS)
cd ../backend
bun install

# Python Service (FastAPI)
cd ../python
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt

# Legacy Frontend (React - optional)
cd ../frontend_old
bun install
```

#### 2. Database Initialization

Set up PostgreSQL with the required schema:

```bash
# Using local PostgreSQL
psql -U postgres -c "CREATE DATABASE c2lconsult;"
psql -U postgres -d c2lconsult -f database/init/01_extensions.sql
psql -U postgres -d c2lconsult -f database/init/02_schema.sql

# Or using Neon/managed database
psql '<your-connection-string>' -f database/init/01_extensions.sql
psql '<your-connection-string>' -f database/init/02_schema.sql
```

#### 3. Environment Configuration

Create a `.env.local` file in the root directory:

```env
# Database Configuration
DATABASE_URL=postgresql://postgres:c2lconsult_pass@localhost:5432/c2lconsult
DB_HOST=localhost
DB_PORT=5432
DB_NAME=c2lconsult
DB_USER=postgres
DB_PASSWORD=c2lconsult_pass

# Python Service
OPENROUTER_API_KEY=your_openrouter_api_key
CACHE_DB_PATH=./cache/normalization_cache.db

# Backend API
PORT=3000
PYTHON_SERVICE_URL=http://localhost:8000
```

#### 4. Start Services

**Option A: Using Docker Compose (Recommended)**
```bash
# Start all services at once
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

**Option B: Start Individually**
```bash
# Terminal 1 - Frontend (TEA Stack)
cd frontend
npm run dev
# Runs on http://localhost:8080

# Terminal 2 - Backend (ElysiaJS)
cd backend
bun run dev
# Runs on http://localhost:3000

# Terminal 3 - Python Service (FastAPI)
cd python
source venv/bin/activate
python main.py
# Runs on http://localhost:8000
# API docs at http://localhost:8000/docs

# Terminal 4 (Optional) - Legacy React Frontend
cd frontend_old
bun run dev
# Runs on http://localhost:5173
```

### Multi-Service Workflow

The application follows this data flow:

1. **Frontend** (Eleventy/Alpine) serves the UI and proxies API requests via serverless functions
2. **Backend** (ElysiaJS) handles data queries, processing stats, and graph endpoints
3. **Python Service** (FastAPI) processes Excel files and applies LLM normalization
4. **PostgreSQL** stores processed data with pgvector for similarity matching
5. **SQLite** caches normalization results to reduce LLM API calls

### Production Environment

The production environment uses:
- **DigitalOcean App Platform** for service hosting
- **DigitalOcean Managed PostgreSQL** with SSL enforcement
- Configuration defined in `do-app.yaml`
- Environment variables set via DigitalOcean App Platform console
- Automatic deployments via GitHub integration

## Architecture Overview

For deeper service-level diagrams and rationale, see [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

### End-to-End Data Pipeline

```
┌─────────────────────┐
│  Excel File Upload  │ (POS exports: Toast, Square, etc.)
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Python Service     │ Pandas parsing → Extract sales data
│  (FastAPI)          │ DeepSeek LLM → Normalize product names
└──────────┬──────────┘ SQLite cache → Store confidence scores
           │
           ▼
┌─────────────────────┐
│  PostgreSQL         │ Store structured data
│  + pgvector         │ Vector embeddings for similarity
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Backend (ElysiaJS) │ Query data, calculate stats
└──────────┬──────────┘ Generate graph data
           │
           ▼
┌─────────────────────┐
│  Frontend (TEA)     │ Dashboard, Analytics, Review UI
│  Eleventy + Alpine  │ Serverless function proxies
└─────────────────────┘
```

### Key Design Principles

1. **Separation of Concerns**: Python handles AI/data processing, TypeScript handles API/queries
2. **Lightweight Frontend**: Static site generation with Alpine.js for minimal JavaScript
3. **Caching Strategy**: SQLite cache reduces expensive LLM API calls
4. **Human-in-the-Loop**: AI suggestions require validation for data quality assurance
5. **Demo Mode**: Backend can fall back to mocked data for demonstrations

## DigitalOcean Deployment

### Prerequisites
1. Install DigitalOcean CLI: `doctl`
2. Authenticate: `doctl auth init`
3. Set your API token: `doctl auth init --access-token <your-token>`

### Deployment Steps

1. **Validate the App Spec**
```bash
cd deploy
chmod +x validate.sh
./validate.sh
```

2. **Deploy to App Platform**
```bash
./deploy.sh
```

2. **Monitor Deployment**
```bash
# Check status
doctl apps list

# View logs
doctl apps logs c2lconsult
```

3. **Database Management**
```bash
# List database clusters
doctl databases list

# Create backup
cd deploy && chmod +x backup.sh && ./backup.sh
```

### Database Configuration

Production database: DigitalOcean Managed PostgreSQL
- Host: `db-postgresql-nyc3-28818-do-user-25660283-0.m.db.ondigitalocean.com`
- Port: `25060`
- Database: `defaultdb`
- User: `doadmin`

SSL is enforced in production with `sslmode=require`.

## Application Features

### Frontend Pages (TEA Stack)

The Eleventy-powered frontend provides these core interfaces:

1. **Dashboard** (`/`) - Overview page with key metrics
   - Total clients, locations, products, and sales
   - Recent uploads table with processing status
   - Quick action links to other sections

2. **Uploads** (`/uploads/`) - File upload interface
   - Drag-and-drop Excel file uploads
   - Support for Toast, Square, and generic POS formats
   - Upload history and status tracking

3. **Data Review** (`/data-review/`) - Human-in-the-Loop validation
   - Review AI-generated product name suggestions
   - Approve or reject normalization results
   - View confidence scores and context

4. **Analytics** (`/analytics/`) - Data insights and visualizations
   - Charts and graphs for sales analysis
   - Data quality metrics
   - Trend analysis and comparisons

5. **Process** (`/process/`) - Data transformation workflow
   - Step-by-step processing pipeline
   - Progress tracking for batch operations
   - Error handling and retry logic

6. **Settings** (`/settings/`) - Configuration management
   - AI model parameters (temperature, max tokens)
   - API key management
   - System preferences

### Serverless Functions

The `frontend/functions/` directory contains lightweight proxy functions that:
- Route API requests to backend services
- Handle CORS and authentication
- Transform data between frontend and backend formats

## API Documentation

### Python Service (FastAPI)

- **Local URL**: `http://localhost:8000`
- **Production URL**: `https://c2lconsult-python-backend.ondigitalocean.app`
- **Interactive Docs**: `/docs` (Swagger UI)
- **Health Check**: `GET /health`

#### Key Endpoints

**1. Excel File Parsing**
```http
POST /api/parse-excel
Content-Type: multipart/form-data

Form Data:
- file: <Excel file>
- pos_type: "toast" | "square" | "generic"
```

**2. Product Name Normalization**
```http
POST /api/analyze-product
Content-Type: application/json

{
  "original_string": "COKE 12OZ BTL",
  "context": {
    "category": "Beverages",
    "price": 2.50
  }
}

Response:
{
  "normalized_name": "Coca-Cola 12oz Bottle",
  "confidence": 0.95,
  "reasoning": "Standardized product name with proper capitalization"
}
```

**3. Batch Product Analysis**
```http
POST /api/batch-analyze
Content-Type: application/json

{
  "strings": ["COKE 12OZ", "PEPSI CAN", "MTN DEW"],
  "context": {"category": "Beverages"}
}
```

**4. Cache Management**
```http
GET /api/cache/stats       # Get cache statistics
DELETE /api/cache/clear    # Clear normalization cache
```

### Backend API (ElysiaJS)

- **Local URL**: `http://localhost:3000`
- **Production URL**: `https://c2lconsult-elysia-backend.ondigitalocean.app`
- **Health Check**: `GET /health`

#### Key Endpoints

**1. Query Data**
```http
GET /api/data?client_id=123&start_date=2024-01-01
```

**2. Processing Stats**
```http
GET /api/stats
Response: { total_clients, total_locations, total_products, total_sales }
```

**3. Graph Data**
```http
GET /api/graph?type=sales&period=monthly
```

**4. Recent Uploads**
```http
GET /api/uploads?limit=10
```

## Data Migration

### From Local to Production

1. **Update Database Schema**
   The production database uses `defaultdb` instead of `c2lconsult`. Run migrations:

```bash
# Connect to production database
export PGPASSWORD="your_db_password"
psql "postgresql://doadmin@${DB_HOST}:25060/defaultdb?sslmode=require"

# Run schema initialization
\i database/init/01_extensions.sql
\i database/init/02_schema.sql
```

2. **Migrate Existing Data**
   Use `pg_dump` and `pg_restore` for data migration:

```bash
# Export from local
pg_dump -h localhost -U postgres -d c2lconsult > c2lconsult_backup.sql

# Import to production
psql -h ${DB_HOST} -U doadmin -d defaultdb -f c2lconsult_backup.sql
```

## Security

### Environment Variables
- **Never commit `.env` files** to version control
- Use DigitalOcean App Platform environment variables for production
- Store sensitive data in DigitalOcean secrets

### Database Security
- SSL encryption enforced in production
- Strong passwords for database access
- Network restrictions on DigitalOcean Managed Database

### API Security
- CORS configured for frontend origins only
- JWT authentication for protected endpoints
- Rate limiting on AI API calls

## Monitoring and Maintenance

### Health Checks
- Application health: `/health` endpoints on all services
- Database health: Connection monitoring in `db.ts`
- AI service: OpenRouter API status checks

### Backups
- **Database**: Daily automated backups by DigitalOcean
- **Manual Backups**: Use `deploy/backup.sh` script
- **File Storage**: DigitalOcean Spaces with versioning

### Logging
- Application logs available via DigitalOcean App Platform
- Structured logging with timestamps and request IDs
- Error tracking for LLM API calls

## Cost Management

### DigitalOcean Resources
- **App Platform**: ~$12/month (3 basic instances)
- **Managed PostgreSQL**: $15/month (1GB RAM)
- **Spaces Storage**: $5/month (5GB + transfer)
- **Total Estimated**: ~$32/month base + usage

### AI Costs
- OpenRouter API: Usage-based pricing
- Monitor via OpenRouter dashboard
- Implement caching to reduce API calls

## Troubleshooting

### Common Issues

1. **Database Connection Errors**
   - Check SSL configuration in production
   - Verify environment variables are set
   - Ensure `rejectUnauthorized: false` for DigitalOcean SSL

2. **AI Service Errors**
   - Verify OpenRouter API key is valid
   - Check rate limits and usage
   - Review cache database permissions

3. **Deployment Issues**
   - Ensure `doctl` is authenticated
   - Check App Platform logs for errors
   - Verify GitHub integration is set up

### Logs and Debugging

```bash
# View application logs
doctl apps logs c2lconsult --service python-backend

# Check database connection
cd backend && bun run test:db

# Test AI integration
curl -X POST https://c2lconsult-python-backend.ondigitalocean.app/api/analyze-product \
  -H "Content-Type: application/json" \
  -d '{"original_string": "test product"}'
```

## Legacy Frontend (frontend_old/)

The `frontend_old/` directory contains a React + TypeScript frontend that is maintained for backward compatibility. It includes:

- **React 19.1** with TypeScript
- **Vite** build tooling
- **Tailwind CSS + DaisyUI** for styling
- **React Router** for navigation
- **Zustand** for state management
- **React Query** for data fetching
- **AG Grid** for advanced table views
- **Framer Motion** for animations

**Usage:**
```bash
cd frontend_old
bun install
bun run dev  # Runs on http://localhost:5173
```

**Note**: This frontend is being phased out in favor of the primary TEA stack frontend for better performance and simpler maintenance.

## Quick Start Guide

### First-Time Setup

1. **Prerequisites Check**
   ```bash
   node --version    # Should be 18+
   bun --version     # Should be latest
   python --version  # Should be 3.10+
   docker --version  # Should be latest
   ```

2. **Install All Dependencies**
   ```bash
   # Frontend (TEA Stack)
   cd frontend && npm install && cd ..
   
   # Backend
   cd backend && bun install && cd ..
   
   # Python Service
   cd python && pip install -r requirements.txt && cd ..
   ```

3. **Set Up Database**
   ```bash
   # Initialize PostgreSQL schema
   psql -U postgres -d c2lconsult -f database/init/01_extensions.sql
   psql -U postgres -d c2lconsult -f database/init/02_schema.sql
   ```

4. **Configure Environment**
   ```bash
   # Create .env.local with your settings
   cp .env.example .env.local  # If example exists
   # Edit .env.local with your database and API keys
   ```

5. **Start All Services**
   ```bash
   # Using Docker Compose (recommended)
   docker-compose up -d
   
   # Or manually in separate terminals
   cd frontend && npm run dev &
   cd backend && bun run dev &
   cd python && python main.py &
   ```

6. **Access the Application**
   - Frontend: http://localhost:8080
   - Backend API: http://localhost:3000/health
   - Python API Docs: http://localhost:8000/docs

### Testing the Pipeline

1. Navigate to http://localhost:8080/uploads/
2. Upload a sample Excel file with sales data
3. View processing status on the dashboard
4. Review AI-generated product names in `/data-review/`
5. Check analytics visualizations in `/analytics/`

## Troubleshooting

### Common Issues

1. **Database Connection Errors**
   - Check SSL configuration in production (`sslmode=require`)
   - Verify environment variables are set correctly
   - Ensure PostgreSQL is running: `pg_isready`
   - For DigitalOcean: Use `rejectUnauthorized: false` for SSL

2. **AI Service Errors**
   - Verify OpenRouter API key is valid and has credits
   - Check rate limits on OpenRouter dashboard
   - Review SQLite cache database permissions
   - Clear cache if stale: `rm python/cache/*.db`

3. **Frontend Build Issues**
   - Clear node_modules: `rm -rf node_modules package-lock.json`
   - Use correct Node version: `nvm use` in frontend directory
   - Check for port conflicts: `lsof -i :8080`

4. **Deployment Issues**
   - Ensure `doctl` is authenticated: `doctl auth list`
   - Check App Platform logs: `doctl apps logs c2lconsult`
   - Verify GitHub integration is set up
   - Validate spec file: `cd deploy && ./validate.sh`

### Logs and Debugging

```bash
# View application logs (production)
doctl apps logs c2lconsult --service python-backend
doctl apps logs c2lconsult --service backend
doctl apps logs c2lconsult --service frontend

# Check local service status
curl http://localhost:3000/health  # Backend
curl http://localhost:8000/health  # Python

# Database connection test
cd backend && bun run test:db  # If test script exists

# Test AI integration
curl -X POST http://localhost:8000/api/analyze-product \
  -H "Content-Type: application/json" \
  -d '{"original_string": "COKE 12OZ", "context": {}}'
```

## Additional Documentation

- **Architecture Details**: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) - Deep dive into system design
- **Frontend README**: [`frontend/README.md`](frontend/README.md) - TEA stack specifics
- **Deployment Scripts**: [`deploy/`](deploy/) - Automation for DigitalOcean
- **Database Schema**: [`database/init/`](database/init/) - SQL initialization scripts
- **Local Development Plan**: [`plan.md`](plan.md) - Setup guide with Neon database

## Contributing

When contributing to this project:
1. Follow existing code style and conventions
2. Test changes locally with Docker Compose
3. Update documentation for new features
4. Run linters before committing (if configured)
5. Ensure all services start successfully

## Support

For issues or questions:
- Check the deployment logs in DigitalOcean console
- Verify environment variables are correctly set
- Review the OpenRouter API dashboard for usage and errors
- Consult [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for system design questions

---

**Built with ❤️ for efficient data transformation**  
**License**: MIT (see individual LICENSE files in subdirectories)  
**Version**: 1.0.0
