#!/bin/bash
set -e

echo "🔍 Verifying environment variable injection..."
echo ""

# Build the Docker image
echo "📦 Building Docker image..."
docker build -t sofia-admin-test . > /dev/null 2>&1

# Run the container in the background
echo "🚀 Starting container..."
CONTAINER_ID=$(docker run -d -p 8080:80 \
  -e VITE_KEYCLOAK_URL=https://test-keycloak.example.com/auth \
  -e VITE_KEYCLOAK_REALM=test-realm \
  -e VITE_KEYCLOAK_CLIENT_ID=test-client \
  -e VITE_API_USERS_BASE_URL=https://test-api-users.example.com \
  -e VITE_API_BASE_URL=https://test-api.example.com \
  sofia-admin-test)

# Wait a moment for the container to start
sleep 2

echo ""
echo "📋 Checking generated files..."
echo ""

# Check if env-config.js exists and has content
echo "1. Checking env-config.js:"
if docker exec "$CONTAINER_ID" test -f /usr/share/nginx/html/env-config.js; then
    echo "   ✅ env-config.js exists"
    echo "   Content:"
    docker exec "$CONTAINER_ID" cat /usr/share/nginx/html/env-config.js | sed 's/^/   /'
else
    echo "   ❌ env-config.js not found"
fi

echo ""
echo "2. Checking index.html for script tag:"
if docker exec "$CONTAINER_ID" grep -q "env-config.js" /usr/share/nginx/html/index.html; then
    echo "   ✅ Script tag found in index.html"
    echo "   Relevant line:"
    docker exec "$CONTAINER_ID" grep "env-config.js" /usr/share/nginx/html/index.html | sed 's/^/   /'
else
    echo "   ❌ Script tag not found in index.html"
fi

echo ""
echo "3. Checking file permissions:"
docker exec "$CONTAINER_ID" ls -la /usr/share/nginx/html/index.html /usr/share/nginx/html/env-config.js 2>/dev/null | sed 's/^/   /' || echo "   ⚠️  Could not check permissions"

echo ""
echo "4. Testing HTTP access:"
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/ || echo "000")
if [ "$HTTP_CODE" = "200" ]; then
    echo "   ✅ HTTP 200 - Server is responding"
    echo "   Try opening: http://localhost:8080"
    echo "   Check browser console for window.env"
else
    echo "   ❌ HTTP $HTTP_CODE - Server not responding correctly"
fi

echo ""
echo "🧹 Cleaning up..."
docker stop "$CONTAINER_ID" > /dev/null 2>&1
docker rm "$CONTAINER_ID" > /dev/null 2>&1

echo ""
echo "✅ Verification complete!"

