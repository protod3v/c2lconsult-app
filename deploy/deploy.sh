#!/bin/bash

# DigitalOcean Deployment Script for C2L Consult
set -e

echo "🚀 Starting C2L Consult deployment to DigitalOcean..."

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
APP_NAME="c2lconsult"
APP_CONFIG="do-app.yaml"

# Validate the app spec before deploying
echo "🔎 Validating app spec..."
if ! ./validate.sh; then
    echo "❌ App spec validation failed. Aborting deployment."
    exit 1
fi

# Deploy to DigitalOcean App Platform
echo "📡 Deploying to DigitalOcean App Platform..."
doctl apps create --spec "$APP_CONFIG"

echo "✅ Deployment initiated successfully!"
echo "🌐 Check deployment status with: doctl apps list"
echo "📊 Monitor logs with: doctl apps logs $APP_NAME"
