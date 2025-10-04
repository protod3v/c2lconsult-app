import pandas as pd
import numpy as np
from datetime import datetime, timedelta

# Set random seed for reproducibility
np.random.seed(42)

# Generate sample data
def generate_sample_sales_data():
    # Product categories and names
    categories = {
        'Wine': ['Cabernet Sauvignon', 'Chardonnay', 'Pinot Noir', 'Merlot', 'Sauvignon Blanc'],
        'Beer': ['IPA', 'Lager', 'Stout', 'Pale Ale', 'Wheat Beer'],
        'Spirits': ['Vodka', 'Whiskey', 'Rum', 'Gin', 'Tequila']
    }

    # Suppliers
    suppliers = ['Local Winery', 'Craft Brewery', 'Distillery Co.', 'Regional Wines', 'Artisan Spirits']

    # Generate data
    data = []
    start_date = datetime(2023, 1, 1)
    
    for _ in range(500):  # 500 sales records
        category = np.random.choice(list(categories.keys()))
        product = np.random.choice(categories[category])
        
        sale_date = start_date + timedelta(days=np.random.randint(0, 365))
        
        data.append({
            'Date': sale_date,
            'Category': category,
            'Product': product,
            'Supplier': np.random.choice(suppliers),
            'Quantity': np.random.randint(1, 10),
            'Unit Price': round(np.random.uniform(10, 100), 2),
            'Total Price': round(np.random.uniform(50, 500), 2),
            'Location': np.random.choice(['Main St', 'Downtown', 'Westside', 'Eastside']),
            'Guest Count': np.random.randint(1, 8)
        })

    # Create DataFrame
    df = pd.DataFrame(data)
    
    # Create multiple sheets
    with pd.ExcelWriter('/home/toby/c2lconsult/python/test_data/sample_sales.xlsx') as writer:
        # Sales sheet
        df.to_excel(writer, sheet_name='Sales', index=False)
        
        # Locations sheet
        locations_df = df[['Location']].drop_duplicates()
        locations_df['Address'] = [
            '123 Main St', 
            '456 Downtown Blvd', 
            '789 Westside Ave', 
            '321 Eastside Road'
        ]
        locations_df.to_excel(writer, sheet_name='Locations', index=False)
        
        # Suppliers sheet
        suppliers_df = df[['Supplier']].drop_duplicates()
        suppliers_list = ['Local Winery', 'Craft Brewery', 'Distillery Co.', 'Regional Wines', 'Artisan Spirits']
        suppliers_df['Contact'] = ['John Doe', 'Jane Smith', 'Mike Johnson', 'Sarah Williams', 'Alex Brown']
        suppliers_df['Email'] = [
            'john@supplier.com', 
            'jane@supplier.com', 
            'mike@supplier.com', 
            'sarah@supplier.com',
            'alex@supplier.com'
        ]
        suppliers_df.to_excel(writer, sheet_name='Suppliers', index=False)

    print("Sample sales data generated successfully!")

# Run the data generation
if __name__ == "__main__":
    generate_sample_sales_data()
