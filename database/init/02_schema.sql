-- Core entities for C2L Consult POS Data Migration Platform

-- Clients table
CREATE TABLE IF NOT EXISTS clients (
    client_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT,
    contact_email TEXT,
    contact_phone TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Locations table
CREATE TABLE IF NOT EXISTS locations (
    location_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID REFERENCES clients(client_id),
    name TEXT NOT NULL,
    address TEXT,
    pos_system TEXT,
    timezone TEXT DEFAULT 'UTC',
    latitude NUMERIC(10, 8),
    longitude NUMERIC(11, 8),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Suppliers table
CREATE TABLE IF NOT EXISTS suppliers (
    supplier_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    contact_name TEXT,
    contact_email TEXT,
    contact_phone TEXT,
    address TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Products table with vector embedding support
CREATE TABLE IF NOT EXISTS products (
    product_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    canonical_name TEXT NOT NULL,
    original_names TEXT[] DEFAULT '{}',
    category TEXT,
    subcategory TEXT,
    supplier_id UUID REFERENCES suppliers(supplier_id),
    description TEXT,
    unit_price NUMERIC(10, 2),
    cost_price NUMERIC(10, 2),
    sku TEXT,
    barcode TEXT,
    tags TEXT[],
    embedding vector(1536),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Sales table
CREATE TABLE IF NOT EXISTS sales (
    sale_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    location_id UUID REFERENCES locations(location_id),
    transaction_ts TIMESTAMP WITH TIME ZONE NOT NULL,
    check_number TEXT,
    guest_count INTEGER,
    total_amount NUMERIC(10, 2),
    payment_method TEXT,
    discount_amount NUMERIC(10, 2) DEFAULT 0,
    tax_amount NUMERIC(10, 2) DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Sale Items table
CREATE TABLE IF NOT EXISTS sale_items (
    sale_item_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sale_id UUID REFERENCES sales(sale_id),
    product_id UUID REFERENCES products(product_id),
    qty NUMERIC(10, 3),
    unit_price NUMERIC(10, 2),
    total_price NUMERIC(10, 2),
    discount_amount NUMERIC(10, 2) DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Raw Ingest table for staging uploaded files
CREATE TABLE IF NOT EXISTS raw_ingest (
    ingest_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    source_file TEXT NOT NULL,
    sheet_name TEXT,
    row_number INTEGER,
    raw_data JSONB,
    processed BOOLEAN DEFAULT FALSE,
    needs_review BOOLEAN DEFAULT FALSE,
    error_details TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Normalization Cache table
CREATE TABLE IF NOT EXISTS normalization_cache (
    cache_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    original_string TEXT NOT NULL,
    original_hash TEXT GENERATED ALWAYS AS (MD5(original_string)) STORED,
    canonical_product_id UUID REFERENCES products(product_id),
    confidence_score NUMERIC(3, 2),
    metadata JSONB,
    last_seen TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(original_hash)
);

-- Normalization Suggestions table
CREATE TABLE IF NOT EXISTS normalization_suggestions (
    suggestion_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    raw_ingest_id UUID REFERENCES raw_ingest(ingest_id),
    field_name TEXT,
    original_value TEXT,
    suggested_value TEXT,
    confidence_score NUMERIC(3, 2),
    llm_model TEXT,
    approved BOOLEAN,
    approved_by TEXT,
    approved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance optimization
CREATE INDEX IF NOT EXISTS idx_products_canonical_name ON products(canonical_name);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_sales_location_id ON sales(location_id);
CREATE INDEX IF NOT EXISTS idx_sales_transaction_ts ON sales(transaction_ts);
CREATE INDEX IF NOT EXISTS idx_sale_items_product_id ON sale_items(product_id);
CREATE INDEX IF NOT EXISTS idx_raw_ingest_processed ON raw_ingest(processed);
CREATE INDEX IF NOT EXISTS idx_normalization_cache_hash ON normalization_cache(original_hash);

-- Vector similarity search index
CREATE INDEX IF NOT EXISTS idx_products_embedding ON products USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
