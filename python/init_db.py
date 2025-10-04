import os
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
import sys

# Load DATABASE_URL from .env.local
from dotenv import load_dotenv
load_dotenv('../.env.local')

DATABASE_URL = os.getenv('DATABASE_URL')
if not DATABASE_URL:
    print("DATABASE_URL not found in .env.local")
    sys.exit(1)

def execute_sql_file(engine, file_path):
    with open(file_path, 'r') as f:
        sql_content = f.read()
    with engine.connect() as conn:
        conn.execute(text(sql_content))
        conn.commit()

try:
    engine = create_engine(DATABASE_URL)
    
    # Execute extensions
    print("Creating extensions...")
    execute_sql_file(engine, '../database/init/01_extensions.sql')
    
    # Execute schema
    print("Creating schema...")
    execute_sql_file(engine, '../database/init/02_schema.sql')
    
    print("Database initialization completed successfully.")
    
except Exception as e:
    print(f"Error during database initialization: {e}")
    sys.exit(1)