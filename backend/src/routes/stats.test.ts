import { Elysia, t } from 'elysia';
import mockDb, { mockClients, mockLocations, mockProducts, mockSales, mockSaleItems } from '../utils/mockDb';

export const testStatsRoutes = new Elysia({ prefix: '/test/stats' })
  // Get overall dashboard statistics
  .get('/dashboard', async () => {
    try {
      const dashboardData = {
        total_clients: mockClients.length,
        total_locations: mockLocations.length,
        total_products: mockProducts.length,
        total_sales: mockSales.length,
        recent_sales: mockSales.filter(s => {
          const sevenDaysAgo = new Date();
          sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
          return new Date(s.transaction_ts) >= sevenDaysAgo;
        }).length
      };

      return {
        success: true,
        data: dashboardData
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
      const { period = 'day' } = query;
      
      // Simple mock trends data
      const trends = [
        { period: '2024-01-15', total_sales: 1, total_amount: 45.50, avg_amount: 45.50 },
        { period: '2024-01-16', total_sales: 2, total_amount: 85.25, avg_amount: 42.63 }
      ];

      return {
        success: true,
        data: trends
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
      const { limit = 10 } = query;
      
      const topProducts = [
        {
          product_id: 1,
          product_name: 'Cabernet Sauvignon',
          category: 'Wine/Red',
          total_quantity: 5,
          total_revenue: 62.50,
          avg_price: 12.50
        },
        {
          product_id: 2,
          product_name: 'Chardonnay',
          category: 'Wine/White',
          total_quantity: 8,
          total_revenue: 132.00,
          avg_price: 16.50
        }
      ];

      return {
        success: true,
        data: topProducts.slice(0, limit)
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
  .get('/category-performance', async () => {
    try {
      const categoryPerformance = [
        {
          category: 'Wine/Red',
          total_quantity: 5,
          total_revenue: 62.50,
          product_count: 1,
          avg_price: 12.50
        },
        {
          category: 'Wine/White',
          total_quantity: 8,
          total_revenue: 132.00,
          product_count: 1,
          avg_price: 16.50
        }
      ];

      return {
        success: true,
        data: categoryPerformance
      };
    } catch (error) {
      console.error('Get category performance error:', error);
      return {
        success: false,
        message: 'Failed to fetch category performance',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  })

  // Get location performance comparison
  .get('/location-performance', async () => {
    try {
      const locationPerformance = [
        {
          location_id: 1,
          location_name: 'Test Location',
          client_name: 'Test Client',
          total_sales: 3,
          total_revenue: 194.50,
          avg_transaction: 64.83,
          total_guests: 6
        }
      ];

      return {
        success: true,
        data: locationPerformance
      };
    } catch (error) {
      console.error('Get location performance error:', error);
      return {
        success: false,
        message: 'Failed to fetch location performance',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  })

  // Get hourly performance patterns
  .get('/hourly-patterns', async () => {
    try {
      const hourlyPatterns = [
        { hour: 12, total_sales: 2, total_revenue: 97.25, avg_transaction: 48.63, total_guests: 4 },
        { hour: 13, total_sales: 1, total_revenue: 97.25, avg_transaction: 97.25, total_guests: 2 }
      ];

      return {
        success: true,
        data: hourlyPatterns
      };
    } catch (error) {
      console.error('Get hourly patterns error:', error);
      return {
        success: false,
        message: 'Failed to fetch hourly patterns',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  });
