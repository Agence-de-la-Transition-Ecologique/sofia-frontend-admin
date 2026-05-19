import Keycloak from 'keycloak-js'
import type { KeycloakPkceMethod } from 'keycloak-js'
import type KeycloakInstance from 'keycloak-js'

// Declare window.env type
declare global {
    interface Window {
      env?: {
        [key: string]: string;
      };
    }
  }

// Safe environment variable getter
const getEnv = (key: string): string => {
    // First try window.env (for Docker/production)
    if (typeof window !== 'undefined' && window.env && window.env[key]) {
      console.log(`[Keycloak] Found ${key} in window.env`);
      return window.env[key];
    }
    
    // Then try import.meta.env (for local development)
    try {
      const value = import.meta.env[key];
      console.log(`[Keycloak] Found ${key} in import.meta.env`);
      return value || '';
    } catch (error) {
      console.warn(`[Keycloak] Failed to get environment variable: ${key}`, error);
      return '';
    }
  };

// Keycloak configuration from environment variables
const keycloakConfig = {
    url: getEnv('VITE_KEYCLOAK_URL') || '',
    realm: getEnv('VITE_KEYCLOAK_REALM') || '',
    clientId: getEnv('VITE_KEYCLOAK_CLIENT_ID') || '',
}

// Default initialization options
const defaultInitOptions = {
    onLoad: 'check-sso' as const, // Check SSO status without redirecting
    pkceMethod: 'S256' as KeycloakPkceMethod, 
    checkLoginIframe: false,
    enableLogging: true,
    silentCheckSsoFallback: false,
    silentCheckSsoRedirectUri: undefined,
}

class KeycloakService {
    private keycloak: KeycloakInstance
    private readonly initOptions = defaultInitOptions
    private initialized = false
    private initPromise: Promise<boolean> | null = null

    constructor() {
        // Validate configuration before creating Keycloak instance
        this.validateConfig()
        this.keycloak = new Keycloak(keycloakConfig)
    }

    /**
     * Validate Keycloak configuration
     */
    private validateConfig(): void {
        if (!keycloakConfig.url) {
            throw new Error('Keycloak URL is not configured. Please set VITE_KEYCLOAK_URL environment variable.')
        }
        if (!keycloakConfig.realm) {
            throw new Error('Keycloak realm is not configured. Please set VITE_KEYCLOAK_REALM environment variable.')
        }
        if (!keycloakConfig.clientId) {
            throw new Error('Keycloak client ID is not configured. Please set VITE_KEYCLOAK_CLIENT_ID environment variable.')
        }
    }

    /**
     * Initialize Keycloak with preconfigured options
     */
    async init(): Promise<boolean> {
        // If already initialized, return the current authentication status
        if (this.initialized) {
            return this.keycloak.authenticated ?? false
        }

        // If initialization is in progress, return the existing promise
        if (this.initPromise) {
            return this.initPromise
        }

        // Start initialization and store the promise
        this.initPromise = (async () => {
            try {
                this.validateConfig()
                const result = await this.keycloak.init(this.initOptions)
                this.initialized = true
                return result
            } catch (error) {
                // Reset promise on error so it can be retried
                this.initPromise = null
                
                console.error('[KeycloakService] Initialization failed:', error)
                
                // Enhanced error logging
                if (error && typeof error === 'object') {
                    if ('error' in error) {
                        console.error('[KeycloakService] Error type:', (error as any).error)
                    }
                    if ('error_description' in error) {
                        console.error('[KeycloakService] Error description:', (error as any).error_description)
                    }
                }
                
                // Create a more descriptive error
                const errorMessage = error instanceof Error 
                    ? error.message 
                    : 'Failed to initialize Keycloak. Please check your configuration and network connection.'
                
                throw new Error(`Keycloak initialization error: ${errorMessage}`)
            }
        })()

        return this.initPromise
    }

    /**
     * Get the default callback redirect URI
     */
    private getDefaultRedirectUri(): string {
        // Use the exact path without trailing slash to match Keycloak wildcard pattern
        // Keycloak pattern: http://localhost:5173/auth/callback/*
        // This will match: http://localhost:5173/auth/callback
        return `${window.location.origin}/auth/callback`
    }

    /**
     * Redirect to Keycloak login
     */
    login(options?: { redirectUri?: string }): void {
        try {
            // Validate that Keycloak is initialized
            if (!this.keycloak) {
                throw new Error('Keycloak instance is not initialized. Call init() first.')
            }

            const redirectUri = options?.redirectUri || this.getDefaultRedirectUri()
            const loginOptions = {
                redirectUri: redirectUri,
            }
            
            this.keycloak.login(loginOptions)
        } catch (error) {
            console.error('[KeycloakService] Login failed:', error)
            const errorMessage = error instanceof Error 
                ? error.message 
                : 'Failed to redirect to login. Please try again or refresh the page.'
            
            throw new Error(`Keycloak login error: ${errorMessage}`)
        }
    }

    /**
     * Logout from Keycloak
     */
    logout(options?: { redirectUri?: string }): void {
        try {
            // Validate that Keycloak is initialized
            if (!this.keycloak) {
                throw new Error('Keycloak instance is not initialized. Call init() first.')
            }

            const logoutOptions = {
                redirectUri: options?.redirectUri || window.location.origin,
            }
            
            this.keycloak.logout(logoutOptions)
        } catch (error) {
            console.error('[KeycloakService] Logout failed:', error)
            const errorMessage = error instanceof Error 
                ? error.message 
                : 'Failed to logout. Please try again or refresh the page.'
            
            throw new Error(`Keycloak logout error: ${errorMessage}`)
        }
    }

    /**
     * Update the access token
     */
    updateToken(minValidity: number = 30): Promise<boolean> {
        return this.keycloak.updateToken(minValidity)
    }

    /**
     * Get the current token
     */
    getToken(): string | undefined {
        return this.keycloak.token
    }

    /**
     * Check if user is authenticated
     */
    isAuthenticated(): boolean | undefined {
        return this.keycloak.authenticated
    }


    /**
     * Set event handlers
     */
    onTokenExpired(callback: () => void): void {
        this.keycloak.onTokenExpired = callback
    }

    onAuthSuccess(callback: () => void): void {
        this.keycloak.onAuthSuccess = callback
    }

    onAuthLogout(callback: () => void): void {
        this.keycloak.onAuthLogout = callback
    }

    /**
     * Get the Keycloak instance (for advanced use cases)
     */
    getInstance(): KeycloakInstance {
        return this.keycloak
    }
}

// Export a singleton instance
export const keycloakService = new KeycloakService()
export default keycloakService

