import os
import psycopg2
from dotenv import load_dotenv
import pandas as pd

# Load DATABASE_URL from .env.local
load_dotenv('../../.env.local')

DATABASE_URL = os.getenv('DATABASE_URL')
if not DATABASE_URL:
    print("DATABASE_URL not found in .env.local")
    exit(1)

def import_items():
    try:
        conn = psycopg2.connect(DATABASE_URL)
        cursor = conn.cursor()
        
        # Read Items sheet
        df = pd.read_excel('elmo_steakhouse.xlsx', sheet_name='Items')
        
        # Clean data
        df = df.dropna(subset=['Item'])  # Remove rows without item name
        df['Sales Category'] = df['Sales Category'].fillna('Uncategorized')
        
        # Import each item as a product
        for index, row in df.iterrows():
            item_name = row['Item']
            category = row['Sales Category']
            avg_price = row['Avg. price'] if pd.notna(row['Avg. price']) else 0
            
            # Insert into products table
            cursor.execute("""
                INSERT INTO products (canonical_name, category, unit_price)
                VALUES (%s, %s, %s)
                ON CONFLICT (canonical_name) DO NOTHING
            """, (item_name, category, avg_price))
        
        conn.commit()
        print(f"Imported {len(df)} items as products.")
        
    except Exception as e:
        print(f"Error during import: {e}")
        if conn:
            conn.rollback()
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

if __name__ == "__main__":
    import_items()
