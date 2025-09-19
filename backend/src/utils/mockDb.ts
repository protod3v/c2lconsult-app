// Mock database for testing when real database is not available
import type { Client, Location, Product, Sale, SaleItem } from './db';

// Mock data for testing
export const mockClients: Client[] = [
  {
    client_id: 1,
    name: 'Test Client',
    created_at: new Date(),
    updated_at: new Date()
  }
];

export const mockLocations: Location[] = [
  {
    location_id: 1,
    client_id: 1,
    name: 'Test Location',
    address: '123 Test St',
    pos_system: 'Toast',
    created_at: new Date(),
    updated_at: new Date()
  }
];

export const mockProducts: Product[] = [
  {
    product_id: 1,
    canonical_name: 'Cabernet Sauvignon',
    original_names: ['Cab Sauv', 'Cabernet'],
    category: 'Wine/Red',
    subcategory: 'Cabernet',
    supplier_id: 1,
    created_at: new Date(),
    updated_at: new Date()
  },
  {
    product_id: 2,
    canonical_name: 'Chardonnay',
    original_names: ['Chard', 'Chardonnay White'],
    category: 'Wine/White',
    subcategory: 'Chardonnay',
    supplier_id: 1,
    created_at: new Date(),
    updated_at: new Date()
  }
];

export const mockSales: Sale[] = [
  {
    sale_id: 1,
    location_id: 1,
    transaction_ts: new Date('2024-01-15T12:30:00'),
    check_number: '001',
    guest_count: 2,
    total_amount: 45.50,
    created_at: new Date()
  }
];

export const mockSaleItems: SaleItem[] = [
  {
    sale_item_id: 1,
    sale_id: 1,
    product_id: 1,
    qty: 1,
    unit_price: 12.50,
    created_at: new Date()
  },
  {
    sale_item_id: 2,
    sale_id: 1,
    product_id: 2,
    qty: 2,
    unit_price: 16.50,
    created_at: new Date()
  }
];

// Mock database functions
export const mockDb = {
  async testConnection(): Promise<boolean> {
    return true;
  },

  async healthCheck() {
    return {
      status: 'healthy',
      database: {
        connected: true,
        client_count: mockClients.length,
        location_count: mockLocations.length,
        product_count: mockProducts.length,
        sale_count: mockSales.length,
        pending_ingestions: 0
      }
    };
  },

  async getClients(): Promise<Client[]> {
    return mockClients;
  },

  async getLocations(clientId: number): Promise<Location[]> {
    return mockLocations.filter(loc => loc.client_id === clientId);
  },

  async getProducts(filters?: { category?: string; search?: string }): Promise<Product[]> {
    let products = mockProducts;
    
    if (filters?.category) {
      products = products.filter(p => p.category === filters.category);
    }
    
    if (filters?.search) {
      const searchLower = filters.search.toLowerCase();
      products = products.filter(p => 
        p.canonical_name.toLowerCase().includes(searchLower) ||
        p.original_names.some(name => name.toLowerCase().includes(searchLower))
      );
    }
    
    return products.slice(0, 100);
  },

  async getSales(filters?: { 
    locationId?: number; 
    startDate?: string; 
    endDate?: string; 
    limit?: number 
  }): Promise<Sale[]> {
    let sales = mockSales;
    
    if (filters?.locationId) {
      sales = sales.filter(s => s.location_id === filters.locationId);
    }
    
    // Simple date filtering for mock data
    if (filters?.startDate) {
      const start = new Date(filters.startDate);
      sales = sales.filter(s => new Date(s.transaction_ts) >= start);
    }
    
    if (filters?.endDate) {
      const end = new Date(filters.endDate);
      sales = sales.filter(s => new Date(s.transaction_ts) <= end);
    }
    
    return sales.slice(0, filters?.limit || 100);
  },

  async getSaleItems(saleId: number): Promise<(SaleItem & { product_name: string })[]> {
    const items = mockSaleItems.filter(item => item.sale_id === saleId);
    return items.map(item => ({
      ...item,
      product_name: mockProducts.find(p => p.product_id === item.product_id)?.canonical_name || 'Unknown'
    }));
  }
};

export default mockDb;
