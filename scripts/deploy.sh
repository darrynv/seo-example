#!/usr/bin/env bash
set -euo pipefail

APP_NAME="charlie-seo"
REGION="syd"
VOLUME_NAME="charlie_data"
VOLUME_SIZE=1

# Check Fly CLI is installed
if ! command -v fly &> /dev/null; then
  echo "Error: fly CLI not found. Install it from https://fly.io/docs/flyctl/install/"
  exit 1
fi

# Check authentication
if ! fly auth whoami &> /dev/null; then
  echo "Error: Not authenticated. Run 'fly auth login' first."
  exit 1
fi

echo "Authenticated as: $(fly auth whoami)"

# Create app if it doesn't exist
if fly apps list --json | grep -q "\"$APP_NAME\""; then
  echo "App '$APP_NAME' already exists, skipping creation."
else
  echo "Creating app '$APP_NAME'..."
  fly apps create "$APP_NAME" --org personal
fi

# Create volume if it doesn't exist
if fly volumes list --app "$APP_NAME" --json | grep -q "\"$VOLUME_NAME\""; then
  echo "Volume '$VOLUME_NAME' already exists, skipping creation."
else
  echo "Creating ${VOLUME_SIZE}GB volume '$VOLUME_NAME' in $REGION..."
  fly volumes create "$VOLUME_NAME" --app "$APP_NAME" --region "$REGION" --size "$VOLUME_SIZE" --yes
fi

# Deploy
echo "Deploying '$APP_NAME'..."
fly deploy --app "$APP_NAME"

echo ""
echo "Deployment complete! Visit https://${APP_NAME}.fly.dev"
