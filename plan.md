# Local Development Plan

This document outlines the steps to run the C2L Consult application locally using a Neon database.

## 1. Environment Configuration

We will create a `.env.local` file in the root directory and populate it with the necessary environment variables for all services.

**Neon Database URL:**
`postgresql://neondb_owner:npg_j9rp0uYCbMcs@ep-lively-forest-addp8hab-pooler.c-2.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require`

## 2. Database Schema Initialization

The database schema needs to be initialized using the provided SQL scripts.

```bash
psql 'postgresql://neondb_owner:npg_j9rp0uYCbMcs@ep-lively-forest-addp8hab-pooler.c-2.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require' -f database/init/01_extensions.sql
psql 'postgresql://neondb_owner:npg_j9rp0uYCbMcs@ep-lively-forest-addp8hab-pooler.c-2.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require' -f database/init/02_schema.sql
```

## 3. Running Services Locally

### Python Backend (FastAPI)

1.  Create a virtual environment: `python -m venv venv`
2.  Activate it: `source venv/bin/activate`
3.  Install dependencies: `pip install -r python/requirements.txt`
4.  Run the server: `cd python && python main.py`

### TypeScript Backend (ElysiaJS)

1.  Install dependencies: `cd backend && bun install`
2.  Run the server: `bun run dev`

### React Frontend

1.  Install dependencies: `cd frontend && bun install`
2.  Run the development server: `bun run dev`
