import os
import psycopg2
from psycopg2 import sql
import sys

# Load DATABASE_URL from .env.local
from dotenv import load_dotenv
load_dotenv('../.env.local')

DATABASE_URL = os.getenv('DATABASE_URL')
if not DATABASE_URL:
    print("DATABASE_URL not found in .env.local")
    sys.exit(1)

def execute_sql_file(cursor, file_path):
    with open(file_path, 'r') as f:
        sql_content = f.read()
    cursor.execute(sql_content)

try:
    conn = psycopg2.connect(DATABASE_URL)
    cursor = conn.cursor()
    
    # Execute extensions
    print("Creating extensions...")
    execute_sql_file(cursor, '../database/init/01_extensions.sql')
    conn.commit()
    
    # Execute schema
    print("Creating schema...")
    execute_sql_file(cursor, '../database/init/02_schema.sql')
    conn.commit()
    
    print("Database initialization completed successfully.")
    
except Exception as e:
    print(f"Error during database initialization: {e}")
    if conn:
        conn.rollback()
finally:
    if cursor:
        cursor.close()
    if conn:
        conn.close()