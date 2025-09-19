# C2L Consult - Data Transformation Platform

## Overview

C2L Consult is an intelligent data transformation platform that converts fragmented Excel-based analytics into a structured, AI-powered system. The platform handles data ingestion from various POS systems, applies intelligent normalization using LLMs, and provides real-time insights for hospitality and retail businesses.

## Key Features

- **Intelligent Data Normalization**: Uses OpenRouter AI (DeepSeek model) for automatic product name standardization
- **Multi-POS System Integration**: Supports Toast, Square, and other POS data sources
- **Excel File Parsing**: Automated extraction and transformation of Excel-based sales data
- **Real-time Insights**: Dashboard with data quality monitoring and processing metrics
- **Human-in-the-Loop Review**: Interface for validating AI suggestions
- **Cloud-Native Architecture**: Deployed on DigitalOcean App Platform

## Technology Stack

### Frontend
- React 18 with TypeScript
- Vite for development
- Tailwind CSS for styling
- Ant Design components

### Backend
- Python FastAPI for data processing and AI integration
- ElysiaJS (TypeScript) for API endpoints
- PostgreSQL with pgvector for vector search
- SQLite for local normalization caching

### AI/ML
- OpenRouter API with DeepSeek models for normalization
- Sentence Transformers for embeddings
- Advanced caching for performance optimization

### Infrastructure
- DigitalOcean App Platform for deployment
- DigitalOcean Managed PostgreSQL for production database
- Docker for containerization
- DigitalOcean Spaces for file storage

## Project Structure

```
c2lconsult/
├── backend/           # ElysiaJS API server
├── frontend/          # React frontend
├── python/            # FastAPI data processing & AI
├── database/          # PostgreSQL schema and migrations
├── deploy/            # Deployment scripts and configuration
├── plan/              # Project planning and documentation
└── README.md          # This file
```

## Environment Setup

### Prerequisites
- Node.js 18+ with Bun package manager
- Python 3.10+
- Docker and Docker Compose
- DigitalOcean account with API token

### Development Environment

1. **Clone and Install Dependencies**
```bash
# Clone repository
git clone <your-repo-url>
cd c2lconsult

# Backend (ElysiaJS)
cd backend
bun install

# Frontend (React)
cd ../frontend
bun install

# Python backend
cd ../python
pip install -r requirements.txt
```

2. **Environment Configuration**
Copy the production environment to local:
```bash
cp .env.production .env.local
```

Edit `.env.local` to use local database:
```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=c2lconsult
DB_USER=postgres
DB_PASSWORD=c2lconsult_pass
DATABASE_URL=postgresql://postgres:c2lconsult_pass@localhost:5432/c2lconsult
```

3. **Start Services**
```bash
# Start all services with Docker Compose
docker-compose up -d

# Or start individually
# Backend
cd backend && bun run dev

# Frontend  
cd frontend && bun run dev

# Python backend
cd python && python main.py
```

### Production Environment

The production environment uses DigitalOcean App Platform with managed PostgreSQL. Configuration is stored in `.env.production` and `do-app.yaml`.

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

## API Documentation

### Python Backend (FastAPI)
- **Base URL**: `https://c2lconsult-python-backend.ondigitalocean.app`
- **Swagger UI**: `/docs`
- **Health Check**: `GET /health`

### Key Endpoints

1. **Excel Parsing**
   ```
   POST /api/parse-excel
   Content-Type: multipart/form-data
   ```

2. **Product Normalization**
   ```
   POST /api/analyze-product
   Content-Type: application/json
   {
     "original_string": "Product name to normalize",
     "context": {...}
   }
   ```

3. **Batch Analysis**
   ```
   POST /api/batch-analyze
   Content-Type: application/json
   {
     "strings": ["product1", "product2"],
     "context": {...}
   }
   ```

### ElysiaJS Backend
- **Base URL**: `https://c2lconsult-elysia-backend.ondigitalocean.app`
- **Health Check**: `GET /health`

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

## Next Steps

1. **Deploy to Production**: Run `./deploy/deploy.sh`
2. **Test End-to-End**: Upload sample Excel file through frontend
3. **Monitor Performance**: Set up alerts for AI usage and database performance
4. **Scale as Needed**: Add more App Platform instances for higher traffic

## Support

For issues or questions:
- Check the deployment logs in DigitalOcean console
- Verify environment variables are correctly set
- Review the OpenRouter API dashboard for usage and errors

---

*Built with ❤️ for efficient data transformation*
