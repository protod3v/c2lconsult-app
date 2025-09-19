import postgres from 'postgres';

// Database connection configuration
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '25060'),
  database: process.env.DB_NAME || 'defaultdb',
  username: process.env.DB_USER || 'doadmin',
  password: process.env.DB_PASSWORD || 'c2lconsult_pass',
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
};

// Create database connection
const sql = postgres({
  host: dbConfig.host,
  port: dbConfig.port,
  database: dbConfig.database,
  username: dbConfig.username,
  password: dbConfig.password,
  ssl: dbConfig.ssl,
  max: 10, // Maximum number of connections
  idle_timeout: 30, // Close idle connections after 30 seconds
  connect_timeout: 30, // Connection timeout in seconds
});

// Database types based on our schema
export interface Client {
  client_id: number;
  name: string;
  created_at: Date;
  updated_at: Date;
}

export interface Location {
  location_id: number;
  client_id: number;
  name: string;
  address: string;
  pos_system: string;
  created_at: Date;
  updated_at: Date;
}

export interface Supplier {
  supplier_id: number;
  name: string;
  created_at: Date;
  updated_at: Date;
}

export interface Product {
  product_id: number;
  canonical_name: string;
  original_names: string[];
  category: string;
  subcategory: string;
  supplier_id: number;
  embedding?: number[];
  created_at: Date;
  updated_at: Date;
}

export interface Sale {
  sale_id: number;
  location_id: number;
  transaction_ts: Date;
  check_number: string;
  guest_count: number;
  total_amount: number;
  created_at: Date;
}

export interface SaleItem {
  sale_item_id: number;
  sale_id: number;
  product_id: number;
  qty: number;
  unit_price: number;
  created_at: Date;
}

export interface RawIngest {
  ingest_id: number;
  source_file: string;
  sheet_name: string;
  row_number: number;
  raw_data: any;
  processed: boolean;
  needs_review: boolean;
  created_at: Date;
}

export interface NormalizationCache {
  cache_id: number;
  original_string: string;
  original_hash: string;
  canonical_product_id: number;
  confidence_score: number;
  metadata: any;
  last_seen: Date;
  created_at: Date;
}

export interface NormalizationSuggestion {
  suggestion_id: number;
  raw_ingest_id: number;
  field_name: string;
  original_value: string;
  suggested_value: string;
  confidence_score: number;
  llm_model: string;
  approved: boolean;
  approved_by: string;
  approved_at: Date;
  created_at: Date;
}

// Database utility functions
export const db = {
  // Test database connection
  async testConnection(): Promise<boolean> {
    try {
      await sql`SELECT 1`;
      return true;
    } catch (error) {
      console.error('Database connection test failed:', error);
      return false;
    }
  },

  // Health check with detailed database status
  async healthCheck() {
    try {
      const [connectionTest, dbStats] = await Promise.all([
        sql`SELECT 1 as test`,
        sql`SELECT 
          (SELECT COUNT(*) FROM clients) as client_count,
          (SELECT COUNT(*) FROM locations) as location_count,
          (SELECT COUNT(*) FROM products) as product_count,
          (SELECT COUNT(*) FROM sales) as sale_count,
          (SELECT COUNT(*) FROM raw_ingest WHERE processed = false) as pending_ingestions`
      ]);

      return {
        status: 'healthy',
        database: {
          connected: true,
          client_count: dbStats[0].client_count,
          location_count: dbStats[0].location_count,
          product_count: dbStats[0].product_count,
          sale_count: dbStats[0].sale_count,
          pending_ingestions: dbStats[0].pending_ingestions
        }
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        database: {
          connected: false,
          error: error instanceof Error ? error.message : 'Unknown database error'
        }
      };
    }
  },

  // Close database connection
  async close(): Promise<void> {
    await sql.end();
  }
};

export default sql;
