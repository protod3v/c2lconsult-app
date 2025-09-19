import { Elysia, t } from 'elysia';
import sql from '../utils/db';

export const statsRoutes = new Elysia({ prefix: '/stats' })
  // Get overall dashboard statistics
  .get('/dashboard', async () => {
    try {
      const [
        totalClients,
        totalLocations,
        totalProducts,
        totalSales,
        recentSales
      ] = await Promise.all([
        sql`SELECT COUNT(*) as count FROM clients`,
        sql`SELECT COUNT(*) as count FROM locations`,
        sql`SELECT COUNT(*) as count FROM products`,
        sql`SELECT COUNT(*) as count FROM sales`,
        sql`SELECT COUNT(*) as count FROM sales WHERE transaction_ts >= NOW() - INTERVAL '7 days'`
      ]);

      return {
        success: true,
        data: {
          total_clients: parseInt(totalClients[0].count),
          total_locations: parseInt(totalLocations[0].count),
          total_products: parseInt(totalProducts[0].count),
          total_sales: parseInt(totalSales[0].count),
          recent_sales: parseInt(recentSales[0].count)
        }
      };
    } catch (error) {
      console.error('Get dashboard stats error:', error);
      return {
        success: false,
        message: 'Failed to fetch dashboard statistics',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  })

  // Get sales trends over time
  .get('/sales-trends', async ({ query }) => {
    try {
      const { period = 'day', locationId, startDate, endDate } = query;
      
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

      let timeGroup: string;
      switch (period) {
        case 'hour':
          timeGroup = `DATE_TRUNC('hour', transaction_ts)`;
          break;
        case 'week':
          timeGroup = `DATE_TRUNC('week', transaction_ts)`;
          break;
        case 'month':
          timeGroup = `DATE_TRUNC('month', transaction_ts)`;
          break;
        default:
          timeGroup = `DATE(transaction_ts)`;
      }

      const result = await sql<{
        period: string;
        total_sales: number;
        total_amount: number;
        avg_amount: number;
      }[]>`
        SELECT 
          ${sql.unsafe(timeGroup)} as period,
          COUNT(*) as total_sales,
          SUM(total_amount) as total_amount,
          AVG(total_amount) as avg_amount
        FROM sales
        ${sql.unsafe(whereClause, params)}
        GROUP BY ${sql.unsafe(timeGroup)}
        ORDER BY period
      `;

      return {
        success: true,
        data: result
      };
    } catch (error) {
      console.error('Get sales trends error:', error);
      return {
        success: false,
        message: 'Failed to fetch sales trends',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }, {
    query: t.Object({
      period: t.Optional(t.Union([
        t.Literal('hour'),
        t.Literal('day'),
        t.Literal('week'),
        t.Literal('month')
      ])),
      locationId: t.Optional(t.Numeric()),
      startDate: t.Optional(t.String()),
      endDate: t.Optional(t.String())
    })
  })

  // Get top products by sales
  .get('/top-products', async ({ query }) => {
    try {
      const { limit = 10, locationId, startDate, endDate } = query;
      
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
        product_id: number;
        product_name: string;
        category: string;
        total_quantity: number;
        total_revenue: number;
        avg_price: number;
      }[]>`
        SELECT 
          p.product_id,
          p.canonical_name as product_name,
          p.category,
          SUM(si.qty) as total_quantity,
          SUM(si.qty * si.unit_price) as total_revenue,
          AVG(si.unit_price) as avg_price
        FROM sale_items si
        JOIN products p ON si.product_id = p.product_id
        JOIN sales s ON si.sale_id = s.sale_id
        ${sql.unsafe(whereClause, params)}
        GROUP BY p.product_id, p.canonical_name, p.category
        ORDER BY total_revenue DESC
        LIMIT ${limit}
      `;

      return {
        success: true,
        data: result
      };
    } catch (error) {
      console.error('Get top products error:', error);
      return {
        success: false,
        message: 'Failed to fetch top products',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }, {
    query: t.Object({
      limit: t.Optional(t.Numeric()),
      locationId: t.Optional(t.Numeric()),
      startDate: t.Optional(t.String()),
      endDate: t.Optional(t.String())
    })
  })

  // Get category performance
  .get('/category-performance', async ({ query }) => {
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
        category: string;
        total_quantity: number;
        total_revenue: number;
        product_count: number;
        avg_price: number;
      }[]>`
        SELECT 
          p.category,
          SUM(si.qty) as total_quantity,
          SUM(si.qty * si.unit_price) as total_revenue,
          COUNT(DISTINCT p.product_id) as product_count,
          AVG(si.unit_price) as avg_price
        FROM sale_items si
        JOIN products p ON si.product_id = p.product_id
        JOIN sales s ON si.sale_id = s.sale_id
        ${sql.unsafe(whereClause, params)}
        WHERE p.category IS NOT NULL
        GROUP BY p.category
        ORDER BY total_revenue DESC
      `;

      return {
        success: true,
        data: result
      };
    } catch (error) {
      console.error('Get category performance error:', error);
      return {
        success: false,
        message: 'Failed to fetch category performance',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }, {
    query: t.Object({
      locationId: t.Optional(t.Numeric()),
      startDate: t.Optional(t.String()),
      endDate: t.Optional(t.String())
    })
  })

  // Get location performance comparison
  .get('/location-performance', async ({ query }) => {
    try {
      const { startDate, endDate } = query;
      
      let whereConditions: string[] = [];
      let params: any[] = [];
      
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
        location_id: number;
        location_name: string;
        client_name: string;
        total_sales: number;
        total_revenue: number;
        avg_transaction: number;
        total_guests: number;
      }[]>`
        SELECT 
          l.location_id,
          l.name as location_name,
          c.name as client_name,
          COUNT(s.sale_id) as total_sales,
          SUM(s.total_amount) as total_revenue,
          AVG(s.total_amount) as avg_transaction,
          SUM(s.guest_count) as total_guests
        FROM sales s
        JOIN locations l ON s.location_id = l.location_id
        JOIN clients c ON l.client_id = c.client_id
        ${sql.unsafe(whereClause, params)}
        GROUP BY l.location_id, l.name, c.name
        ORDER BY total_revenue DESC
      `;

      return {
        success: true,
        data: result
      };
    } catch (error) {
      console.error('Get location performance error:', error);
      return {
        success: false,
        message: 'Failed to fetch location performance',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }, {
    query: t.Object({
      startDate: t.Optional(t.String()),
      endDate: t.Optional(t.String())
    })
  })

  // Get hourly performance patterns
  .get('/hourly-patterns', async ({ query }) => {
    try {
      const { locationId, startDate, endDate } = query;
      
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

      const result = await sql<{
        hour: number;
        total_sales: number;
        total_revenue: number;
        avg_transaction: number;
        total_guests: number;
      }[]>`
        SELECT 
          EXTRACT(HOUR FROM transaction_ts) as hour,
          COUNT(*) as total_sales,
          SUM(total_amount) as total_revenue,
          AVG(total_amount) as avg_transaction,
          SUM(guest_count) as total_guests
        FROM sales
        ${sql.unsafe(whereClause, params)}
        GROUP BY EXTRACT(HOUR FROM transaction_ts)
        ORDER BY hour
      `;

      return {
        success: true,
        data: result
      };
    } catch (error) {
      console.error('Get hourly patterns error:', error);
      return {
        success: false,
        message: 'Failed to fetch hourly patterns',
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
