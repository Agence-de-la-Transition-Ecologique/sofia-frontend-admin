#!/bin/sh
set -e

# Inject environment variables into the HTML before starting nginx
if [ -f /docker/env-inject.sh ]; then
    echo "Injecting environment variables..."
    # Ensure we can write to the directory (run as root)
    chmod 755 /usr/share/nginx/html 2>/dev/null || true
    /docker/env-inject.sh
    # Ensure all files are readable by nginx user after injection
    chown -R 101:101 /usr/share/nginx/html 2>/dev/null || true
    chmod -R 755 /usr/share/nginx/html 2>/dev/null || true
fi

# Configure DNS resolver from /etc/resolv.conf
# This works in both Docker and Kubernetes (any container runtime)
# Replace the default 127.0.0.11 with the actual DNS IP from /etc/resolv.conf if available
if [ -f /etc/resolv.conf ]; then
    # Extract the first nameserver IP from /etc/resolv.conf
    DNS_IP=$(grep -E '^nameserver' /etc/resolv.conf | head -1 | awk '{print $2}' || echo "")
    if [ -n "$DNS_IP" ] && [ "$DNS_IP" != "127.0.0.11" ]; then
        echo "Using DNS resolver from /etc/resolv.conf: $DNS_IP"
        # Replace the default 127.0.0.11 with the actual DNS IP
        sed -i "s|resolver 127.0.0.11|resolver $DNS_IP|g" /etc/nginx/nginx.conf
    else
        echo "Using default DNS resolver 127.0.0.11 (Docker DNS)"
    fi
else
    echo "Warning: /etc/resolv.conf not found, using default DNS resolver 127.0.0.11"
fi

# Substitute backend URLs in nginx config
# Configure users backend (VITE_API_USERS_BASE_URL)
if [ -n "$VITE_API_USERS_BASE_URL" ]; then
    echo "Configuring nginx proxy to users backend: $VITE_API_USERS_BASE_URL"
    # Remove trailing slash from backend URL if present
    USERS_BACKEND_URL=$(echo "$VITE_API_USERS_BASE_URL" | sed 's|/$||')
    # Escape special characters for sed
    ESCAPED_USERS_URL=$(echo "$USERS_BACKEND_URL" | sed 's/[[\.*^$()+?{|]/\\&/g')
    # Replace placeholder in nginx config (both in set directive and proxy_pass)
    sed -i "s|__USERS_BACKEND_URL__|$ESCAPED_USERS_URL|g" /etc/nginx/nginx.conf
    echo "Users backend proxy configured successfully"
else
    echo "Warning: VITE_API_USERS_BASE_URL not set, users backend proxy will not work"
    # Remove the users proxy location block if backend URL is not configured
    sed -i '/location ~ \^\/api\/v2\/users-backend\//,/^        }/d' /etc/nginx/nginx.conf || true
fi

# Configure main backend (VITE_API_BASE_URL)
if [ -n "$VITE_API_BASE_URL" ]; then
    echo "Configuring nginx proxy to main backend: $VITE_API_BASE_URL"
    # Remove trailing slash from backend URL if present
    MAIN_BACKEND_URL=$(echo "$VITE_API_BASE_URL" | sed 's|/$||')
    # Escape special characters for sed
    ESCAPED_MAIN_URL=$(echo "$MAIN_BACKEND_URL" | sed 's/[[\.*^$()+?{|]/\\&/g')
    # Replace placeholder in nginx config (both in set directive and proxy_pass)
    sed -i "s|__MAIN_BACKEND_URL__|$ESCAPED_MAIN_URL|g" /etc/nginx/nginx.conf
    echo "Main backend proxy configured successfully"
else
    echo "Warning: VITE_API_BASE_URL not set, main backend proxy will not work"
    # Remove the main proxy location block if backend URL is not configured
    sed -i '/location ~ \^\/api\/v2\/main-backend\//,/^        }/d' /etc/nginx/nginx.conf || true
fi

echo "Note: Backends can be HTTP or HTTPS - nginx will proxy them transparently"


# first arg is `-f` or `--some-option`
if [ "${1#-}" != "$1" ]; then
	set -- nginx -g "daemon off;" "$@"
fi

exec "$@"