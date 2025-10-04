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

def import_clients_locations():
    try:
        conn = psycopg2.connect(DATABASE_URL)
        cursor = conn.cursor()
        
        # Read Locations sheet
        locations_df = pd.read_excel('sample_sales.xlsx', sheet_name='Locations')
        
        # Read Suppliers sheet (treat as clients for now)
        suppliers_df = pd.read_excel('sample_sales.xlsx', sheet_name='Suppliers')
        
        # Insert clients (using suppliers as clients)
        for index, row in suppliers_df.iterrows():
            client_name = row['Supplier']
            cursor.execute("""
                INSERT INTO clients (name)
                VALUES (%s)
                ON CONFLICT (name) DO NOTHING
            """, (client_name,))
        
        # Insert locations (link to first client)
        first_client_id_result = cursor.execute("SELECT client_id FROM clients LIMIT 1")
        first_client_id = cursor.fetchone()[0] if cursor.rowcount > 0 else None
        
        for index, row in locations_df.iterrows():
            location_name = row['Location']
            address = row['Address']
            cursor.execute("""
                INSERT INTO locations (name, address, client_id)
                VALUES (%s, %s, %s)
                ON CONFLICT (name) DO NOTHING
            """, (location_name, address, first_client_id))
        
        conn.commit()
        print(f"Imported {len(suppliers_df)} clients and {len(locations_df)} locations.")
        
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
    import_clients_locations()
