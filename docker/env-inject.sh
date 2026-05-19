#!/bin/sh
set -e

# Script to inject environment variables into the HTML file as window.env
# This allows runtime configuration in Docker containers

HTML_FILE="/usr/share/nginx/html/index.html"
ENV_JS_FILE="/usr/share/nginx/html/env-config.js"

# List of environment variables to inject (all VITE_ prefixed vars)
ENV_VARS="VITE_KEYCLOAK_URL VITE_KEYCLOAK_REALM VITE_KEYCLOAK_CLIENT_ID VITE_API_USERS_BASE_URL VITE_API_BASE_URL"

# Build the window.env object as JSON
echo "window.env = {" > "$ENV_JS_FILE"

FIRST=true
for VAR in $ENV_VARS; do
    VALUE=$(eval echo "\$$VAR")
    if [ -n "$VALUE" ]; then
        if [ "$FIRST" = false ]; then
            echo "," >> "$ENV_JS_FILE"
        fi
        # Escape backslashes, quotes, and newlines in the value for JSON
        # Use printf for better portability
        ESCAPED_VALUE=$(printf '%s' "$VALUE" | sed 's/\\/\\\\/g' | sed 's/"/\\"/g' | sed ':a;N;$!ba;s/\n/\\n/g')
        printf "  \"%s\": \"%s\"" "$VAR" "$ESCAPED_VALUE" >> "$ENV_JS_FILE"
        FIRST=false
    fi
done

echo "" >> "$ENV_JS_FILE"
echo "};" >> "$ENV_JS_FILE"

# Set permissions for env-config.js (nginx user: UID 101, GID 101)
chown 101:101 "$ENV_JS_FILE" 2>/dev/null || true
chmod 644 "$ENV_JS_FILE"

# Inject the script tag into index.html before the closing </body> tag or before the main script
# Check if the script tag already exists
if ! grep -q "env-config.js" "$HTML_FILE"; then
    TMP_FILE=$(mktemp)
    # Try to insert before the first script tag (Vite outputs script tags in the body)
    # Handle both development and production builds
    if grep -q '<script type="module"' "$HTML_FILE"; then
        # Insert before the first module script (Vite's main entry point)
        awk '/<script type="module"/ && !found {print "  <script src=\"/env-config.js\"></script>"; found=1} {print;}' "$HTML_FILE" > "$TMP_FILE"
    elif grep -q '<script' "$HTML_FILE"; then
        # Insert before any script tag
        awk '/<script/ && !found {print "  <script src=\"/env-config.js\"></script>"; found=1} {print;}' "$HTML_FILE" > "$TMP_FILE"
    else
        # Fallback: insert before closing body tag
        awk '/<\/body>/ {print "  <script src=\"/env-config.js\"></script>";} {print;}' "$HTML_FILE" > "$TMP_FILE"
    fi
    mv "$TMP_FILE" "$HTML_FILE"
    # Ensure nginx user can read the modified file (nginx user: UID 101, GID 101)
    chown 101:101 "$HTML_FILE" 2>/dev/null || true
    chmod 644 "$HTML_FILE"
fi

echo "Environment variables injected successfully"

