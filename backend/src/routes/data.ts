import { Elysia, t } from 'elysia';
import sql from '../utils/db';
import type { Client, Location, Product, Sale, SaleItem } from '../utils/db';

export const dataRoutes = new Elysia({ prefix: '/data' })
  // Get all clients
  .get('/clients', async () => {
    try {
      const result = await sql<Client[]>`
        SELECT * FROM clients ORDER BY name
      `;

      return {
        success: true,
        data: result
      };
    } catch (error) {
      console.error('Get clients error:', error);
      return {
        success: false,
        message: 'Failed to fetch clients',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  })

  // Get locations for a client
  .get('/clients/:clientId/locations', async ({ params }) => {
    try {
      const { clientId } = params;
      const result = await sql<Location[]>`
        SELECT * FROM locations 
        WHERE client_id = ${clientId} 
        ORDER BY name
      `;

      return {
        success: true,
        data: result
      };
    } catch (error) {
      console.error('Get locations error:', error);
      return {
        success: false,
        message: 'Failed to fetch locations',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }, {
    params: t.Object({
      clientId: t.Numeric()
    })
  })

  // Get products with optional filtering
  .get('/products', async ({ query }) => {
    try {
      const { category, search } = query;
      
      let whereClause = sql``;
      if (category) {
        whereClause = sql`WHERE category = ${category}`;
      }
      if (search) {
        whereClause = category 
          ? sql`${whereClause} AND canonical_name ILIKE ${'%' + search + '%'}`
          : sql`WHERE canonical_name ILIKE ${'%' + search + '%'}`;
      }

      const result = await sql<Product[]>`
        SELECT * FROM products 
        ${whereClause}
        ORDER BY canonical_name
        LIMIT 100
      `;

      return {
        success: true,
        data: result
      };
    } catch (error) {
      console.error('Get products error:', error);
      return {
        success: false,
        message: 'Failed to fetch products',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }, {
    query: t.Object({
      category: t.Optional(t.String()),
      search: t.Optional(t.String())
    })
  })

  // Get sales data with filtering
  .get('/sales', async ({ query }) => {
    try {
      const { locationId, startDate, endDate, limit = 100 } = query;
      
      let whereConditions: string[] = [];
      let params: any[] = [];
      
      if (locationId) {
        whereConditions.push(`location_id = $${params.length + 1}`);
        params.push(locationId);
      }
      if (startDate) {
        whereConditions.push(`transaction_ts >= $${params.length + 1}::timestamp`);
        params.push(startDate);
      }
      if (endDate) {
        whereConditions.push(`transaction_ts <= $${params.length + 1}::timestamp`);
        params.push(endDate);
      }
      
      const whereClause = whereConditions.length > 0 
        ? `WHERE ${whereConditions.join(' AND ')}` 
        : '';

      const result = await sql<Sale[]>`
        SELECT * FROM sales 
        ${sql.unsafe(whereClause, params)}
        ORDER BY transaction_ts DESC
        LIMIT ${limit}
      `;

      return {
        success: true,
        data: result
      };
    } catch (error) {
      console.error('Get sales error:', error);
      return {
        success: false,
        message: 'Failed to fetch sales',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }, {
    query: t.Object({
      locationId: t.Optional(t.Numeric()),
      startDate: t.Optional(t.String()),
      endDate: t.Optional(t.String()),
      limit: t.Optional(t.Numeric())
    })
  })

  // Get sale items for a specific sale
  .get('/sales/:saleId/items', async ({ params }) => {
    try {
      const { saleId } = params;
      const result = await sql<SaleItem[]>`
        SELECT si.*, p.canonical_name as product_name
        FROM sale_items si
        JOIN products p ON si.product_id = p.product_id
        WHERE si.sale_id = ${saleId}
        ORDER BY si.sale_item_id
      `;

      return {
        success: true,
        data: result
      };
    } catch (error) {
      console.error('Get sale items error:', error);
      return {
        success: false,
        message: 'Failed to fetch sale items',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }, {
    params: t.Object({
      saleId: t.Numeric()
    })
  })

  // Get sales summary statistics
  .get('/stats/sales-summary', async ({ query }) => {
    try {
      const { locationId, startDate, endDate } = query;
      
      let whereConditions: string[] = [];
      let params: any[] = [];
      
      if (locationId) {
        whereConditions.push(`s.location_id = $${params.length + 1}`);
        params.push(locationId);
      }
      if (startDate) {
        whereConditions.push(`s.transaction_ts >= $${params.length + 1}::timestamp`);
        params.push(startDate);
      }
      if (endDate) {
        whereConditions.push(`s.transaction_ts <= $${params.length + 1}::timestamp`);
        params.push(endDate);
      }
      
      const whereClause = whereConditions.length > 0 
        ? `WHERE ${whereConditions.join(' AND ')}` 
        : '';

      const result = await sql<{
        total_sales: number;
        total_amount: number;
        avg_transaction: number;
        total_guests: number;
        avg_guests_per_check: number;
      }[]>`
        SELECT 
          COUNT(*) as total_sales,
          SUM(total_amount) as total_amount,
          AVG(total_amount) as avg_transaction,
          SUM(guest_count) as total_guests,
          AVG(guest_count) as avg_guests_per_check
        FROM sales s
        ${sql.unsafe(whereClause, params)}
      `;

      return {
        success: true,
        data: result[0]
      };
    } catch (error) {
      console.error('Get sales summary error:', error);
      return {
        success: false,
        message: 'Failed to fetch sales summary',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }, {
    query: t.Object({
      locationId: t.Optional(t.Numeric()),
      startDate: t.Optional(t.String()),
      endDate: t.Optional(t.String())
    })
  });
