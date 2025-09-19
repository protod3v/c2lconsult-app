-- Enable pgvector extension for vector embeddings
CREATE EXTENSION IF NOT EXISTS vector;

-- Enable Apache AGE extension for graph queries (optional)
-- Uncomment if you want to use graph capabilities
-- CREATE EXTENSION IF NOT EXISTS age;

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable full-text search capabilities
CREATE EXTENSION IF NOT EXISTS pg_trgm;
