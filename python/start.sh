#!/bin/bash

# Ensure the script is executable
# chmod +x start.sh

# Load environment variables
set -a
source .env
set +a

# Create logs directory if it doesn't exist
mkdir -p logs

# Activate virtual environment (if using one)
# source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run database migrations (placeholder - implement actual migration logic)
# python db_migrate.py

# Start the FastAPI server with Uvicorn
uvicorn main:app \
    --host $PYTHON_API_HOST \
    --port $PYTHON_API_PORT \
    --reload \
    --log-level ${LOG_LEVEL,,} \
    --log-config logging.conf
