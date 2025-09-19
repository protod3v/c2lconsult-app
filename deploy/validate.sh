#!/bin/bash

# DigitalOcean App Spec Validation Script
set -e

echo "🔎 Validating DigitalOcean app spec..."

# Set variables
APP_CONFIG="do-app.yaml"

# Validate the app spec
if ! doctl apps spec validate "$APP_CONFIG"; then
    echo "❌ App spec validation failed. Please check the errors above."
    exit 1
fi

echo "✅ App spec validation successful."