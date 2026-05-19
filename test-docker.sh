#!/bin/bash
set -e

echo "🧪 Testing Docker build and environment variable injection..."
echo ""

# Build the Docker image
echo "📦 Building Docker image..."
docker build -t sofia-admin-test .

# Run the container with test environment variables
echo ""
echo "🚀 Starting container with test environment variables..."
echo "   (Press Ctrl+C to stop)"
echo ""

docker run --rm -p 8080:80 \
  -e VITE_KEYCLOAK_URL=https://test-keycloak.example.com/auth \
  -e VITE_KEYCLOAK_REALM=test-realm \
  -e VITE_KEYCLOAK_CLIENT_ID=test-client \
  -e VITE_API_USERS_BASE_URL=https://test-api-users.example.com \
  -e VITE_API_BASE_URL=https://test-api.example.com \
  sofia-admin-test

