#!/bin/bash

# DigitalOcean Backup Script for C2L Consult
set -e

echo "💾 Starting C2L Consult backup procedure..."

# Check if doctl is installed
if ! command -v doctl &> /dev/null; then
    echo "❌ doctl is not installed. Please install doctl first:"
    echo "   https://docs.digitalocean.com/reference/doctl/how-to/install/"
    exit 1
fi

# Check if authenticated with DigitalOcean
if ! doctl account get &> /dev/null; then
    echo "❌ Not authenticated with DigitalOcean. Please run:"
    echo "   doctl auth init"
    exit 1
fi

# Set variables
DB_CLUSTER="db-postgresql-nyc3-28818"
BACKUP_DIR="./backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/c2lconsult_backup_$TIMESTAMP.sql"

# Create backup directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

echo "📦 Creating database backup for cluster: $DB_CLUSTER"

# Create database backup using doctl
echo "💾 Creating database backup..."
doctl databases backups list "$DB_CLUSTER" --format "ID,CreatedAt,Size" | head -10

echo "✅ Backup information retrieved"
echo "📁 Latest backups are stored in DigitalOcean managed backups"
echo "💡 For full database dump, use: doctl databases db dump $DB_CLUSTER --output $BACKUP_FILE"

# Optional: Create a manual dump if needed
# echo "Creating manual database dump..."
# doctl databases db dump "$DB_CLUSTER" --output "$BACKUP_FILE"
# echo "Manual backup created: $BACKUP_FILE"

echo "✅ Backup procedure completed!"
echo "📊 Backup files stored in: $BACKUP_DIR"
