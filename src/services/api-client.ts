import keycloakService from './keycloak-service'

// // Declare window.env type (if not already declared globally)
// declare global {
//   interface Window {
//     env?: {
//       [key: string]: string;
//     };
//   }
// }

// // Safe environment variable getter
// const getEnv = (key: string): string => {
//   // First try window.env (for Docker/production)
//   if (typeof window !== 'undefined' && window.env && window.env[key]) {
//     return window.env[key];
//   }
  
//   // Then try import.meta.env (for local development)
//   try {
//     const value = import.meta.env[key];
//     return value || '';
//   } catch (error) {
//     console.warn(`[API Client] Failed to get environment variable: ${key}`, error);
//     return '';
//   }
// };

// Get API base URL from environment
// const getApiBaseUrl = (envKey: string = 'VITE_API_USERS_BASE_URL'): string => {
//   const baseUrl = getEnv(envKey);
//   if (!baseUrl) {
//     throw new Error(`API base URL is not configured. Please set ${envKey} environment variable.`);
//   }
//   // Preserve trailing slash if present (don't remove it)
//   return baseUrl;
// };


const getApiBaseUrl = (): string => {
  // Always return empty string to use relative URLs
  // Nginx proxy handles routing to the backend configured via VITE_API_USERS_BASE_URL
  // This way:
  // - Browser sees same-origin requests (no CORS)
  // - Browser sees HTTPS requests (no Mixed Content)
  // - Nginx proxies to backend (can be HTTP or HTTPS)
  return '';
};

export type BackendType = 'users' | 'main';

// Request configuration interface
export interface RequestConfig extends RequestInit {
  skipAuth?: boolean; // Option to skip authentication for public endpoints
  backend?: BackendType; // Which backend to use: 'users' or 'main' (default: 'main')
}

// Response wrapper for better error handling
export interface ApiResponse<T = any> {
  data: T;
  status: number;
  statusText: string;
}

// Custom error class for API errors
export class ApiError extends Error {
  public status: number;
  public statusText: string;
  public data?: any;

  constructor(
    message: string,
    status: number,
    statusText: string,
    data?: any
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.statusText = statusText;
    this.data = data;
  }
}

/**
 * Base API Client class
 * Provides reusable methods for making authenticated API calls
 */
class ApiClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl = getApiBaseUrl()
  }

  /**
   * Get authentication headers
   */
  private async getHeaders(config?: RequestConfig): Promise<Record<string, string>> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    // Add Authorization header if not skipping auth
    if (!config?.skipAuth) {
      let token = keycloakService.getToken();
      
      if (!token) {
        // Token might be expired, try to update it
        try {
          await keycloakService.updateToken(30);
          token = keycloakService.getToken();
        } catch (error) {
          console.error('[API Client] Failed to get/refresh token:', error);
          throw new Error('Authentication failed. Please log in again.');
        }
      }
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      } else {
        console.error('[API Client] No authentication token available after refresh attempt');
        throw new Error('No authentication token available');
      }
    }

    // Merge with any custom headers from config
    // Convert Headers object to plain object if needed
    if (config?.headers) {
      if (config.headers instanceof Headers) {
        config.headers.forEach((value, key) => {
          headers[key] = value;
        });
      } else if (Array.isArray(config.headers)) {
        config.headers.forEach(([key, value]) => {
          headers[key] = value;
        });
      } else {
        Object.assign(headers, config.headers);
      }
    }

    return headers;
  }

  /**
   * Build full URL from endpoint
   * Automatically prefixes all endpoints with /api/v2
   * Preserves trailing slashes in endpoints
   */
  private buildUrl(endpoint: string, backend?: BackendType): string {
    // Remove leading slash from endpoint if present
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;

    // Use different path prefixes to route to different backends via nginx
    // Nginx will strip the backend prefix and proxy to the correct backend
    const backendPrefix = backend === 'users' ? 'users-backend' : 'main-backend';
    
    // Always use relative URL - nginx will proxy to the correct backend
    // This avoids CORS and Mixed Content issues
    return `/api/v2/${backendPrefix}/${cleanEndpoint}`;
  }

  /**
   * Handle response and parse JSON
   */
  private async handleResponse<T>(response: Response): Promise<ApiResponse<T>> {
    const contentType = response.headers.get('content-type');
    const isJson = contentType?.includes('application/json');

    let data: T;
    if (isJson) {
      try {
        data = await response.json();
      } catch (error) {
        // If JSON parsing fails, return empty object
        data = {} as T;
      }
    } else {
      // For non-JSON responses, return text
      const text = await response.text();
      data = text as unknown as T;
    }

    if (!response.ok) {
      throw new ApiError(
        `API request failed: ${response.statusText}`,
        response.status,
        response.statusText,
        data
      );
    }

    return {
      data,
      status: response.status,
      statusText: response.statusText,
    };
  }

  /**
   * Generic request method
   */
  private async request<T>(
    endpoint: string,
    config?: RequestConfig
  ): Promise<ApiResponse<T>> {
    try {
      const backend = config?.backend || 'users';
      const url = this.buildUrl(endpoint, backend);
      const headers = await this.getHeaders(config);

      const response = await fetch(url, {
        ...config,
        headers,
      });

      return await this.handleResponse<T>(response);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      
      // Handle network errors or other fetch errors
      if (error instanceof Error) {
        const errorMessage = error.message.toLowerCase();
        const isNetworkError = error.name === 'TypeError' && (
          errorMessage.includes('fetch') || 
          errorMessage.includes('networkerror') ||
          errorMessage.includes('failed to fetch')
        );
        
        // Detect CORS errors - these often manifest as network errors
        // Check browser console for CORS messages, or if it's a network error with status 0
        if (errorMessage.includes('cors') || 
            errorMessage.includes('access-control-allow-origin') ||
            (isNetworkError && errorMessage.includes('preflight'))) {
          throw new ApiError(
            `CORS Error: The backend server at ${this.baseUrl} is not configured to allow requests from ${window.location.origin}. ` +
            `Please configure the backend CORS settings to include 'Access-Control-Allow-Origin' header with value '${window.location.origin}' or '*' for all origins.`,
            0,
            'CORS Error',
            { 
              originalError: error.message, 
              origin: window.location.origin, 
              target: this.baseUrl,
              hint: 'This is a server-side configuration issue. The backend must allow CORS requests from the frontend origin.'
            }
          );
        }
        
        // Generic network/fetch errors
        if (isNetworkError) {
          throw new ApiError(
            `Network error: Unable to reach the backend server at ${this.baseUrl}. ` +
            `This could be a CORS issue, network connectivity problem, or the server may be down. ` +
            `Check the browser console for more details.`,
            0,
            'Network Error',
            { originalError: error.message, target: this.baseUrl }
          );
        }
        
        throw new ApiError(
          `Network error: ${error.message}`,
          0,
          'Network Error',
          error
        );
      }
      
      throw new ApiError(
        'Unknown error occurred',
        0,
        'Unknown Error',
        error
      );
    }
  }

  /**
   * GET request
   */
  async get<T = any>(endpoint: string, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      ...config,
      method: 'GET',
    });
  }

  /**
   * POST request
   */
  async post<T = any>(
    endpoint: string,
    data?: any,
    config?: RequestConfig
  ): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      ...config,
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  /**
   * PUT request
   */
  async put<T = any>(
    endpoint: string,
    data?: any,
    config?: RequestConfig
  ): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      ...config,
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  /**
   * PATCH request
   */
  async patch<T = any>(
    endpoint: string,
    data?: any,
    config?: RequestConfig
  ): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      ...config,
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  /**
   * DELETE request
   */
  async delete<T = any>(endpoint: string, config?: RequestConfig, data?: any): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      ...config,
      method: 'DELETE',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  /**
   * Upload file with FormData (for file uploads)
   * Returns raw Response object - does not parse JSON or handle response
   * This is useful for SSE streams or other non-JSON responses
   */
  async uploadFile(
    endpoint: string,
    formData: FormData,
    config?: RequestConfig
  ): Promise<Response> {
    try {
      const backend = config?.backend || 'main';
      const url = this.buildUrl(endpoint, backend);
      
      // Get headers but exclude Content-Type for FormData (browser will set it with boundary)
      const headers: Record<string, string> = {};
      
      // Add Authorization header if not skipping auth
      if (!config?.skipAuth) {
        let token = keycloakService.getToken();
        
        if (!token) {
          // Token might be expired, try to update it
          try {
            await keycloakService.updateToken(30);
            token = keycloakService.getToken();
          } catch (error) {
            console.error('[API Client] Failed to get/refresh token:', error);
            throw new Error('Authentication failed. Please log in again.');
          }
        }
        
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        } else {
          console.error('[API Client] No authentication token available after refresh attempt');
          throw new Error('No authentication token available');
        }
      }

      // Merge with any custom headers from config (but skip Content-Type)
      if (config?.headers) {
        if (config.headers instanceof Headers) {
          config.headers.forEach((value, key) => {
            // Don't override Content-Type - let browser set it for FormData
            if (key.toLowerCase() !== 'content-type') {
              headers[key] = value;
            }
          });
        } else if (Array.isArray(config.headers)) {
          config.headers.forEach(([key, value]) => {
            if (key.toLowerCase() !== 'content-type') {
              headers[key] = value;
            }
          });
        } else if (typeof config.headers === 'object') {
          Object.keys(config.headers).forEach(key => {
            if (key.toLowerCase() !== 'content-type') {
              const value = (config.headers as Record<string, string>)[key];
              if (value) {
                headers[key] = value;
              }
            }
          });
        }
      }

      const response = await fetch(url, {
        ...config,
        method: config?.method || 'POST',
        headers,
        body: formData,
      });

      return response;
    } catch (error) {
      if (error instanceof Error) {
        const errorMessage = error.message.toLowerCase();
        const isNetworkError = error.name === 'TypeError' && (
          errorMessage.includes('fetch') || 
          errorMessage.includes('networkerror') ||
          errorMessage.includes('failed to fetch')
        );
        
        if (errorMessage.includes('cors') || 
            errorMessage.includes('access-control-allow-origin') ||
            (isNetworkError && errorMessage.includes('preflight'))) {
          throw new ApiError(
            `CORS Error: The backend server is not configured to allow requests from ${window.location.origin}. ` +
            `Please configure the backend CORS settings.`,
            0,
            'CORS Error',
            { 
              originalError: error.message, 
              origin: window.location.origin,
              hint: 'This is a server-side configuration issue. The backend must allow CORS requests from the frontend origin.'
            }
          );
        }
        
        if (isNetworkError) {
          throw new ApiError(
            `Network error: Unable to reach the backend server. ` +
            `This could be a CORS issue, network connectivity problem, or the server may be down.`,
            0,
            'Network Error',
            { originalError: error.message }
          );
        }
        
        throw new ApiError(
          `Network error: ${error.message}`,
          0,
          'Network Error',
          error
        );
      }
      
      throw new ApiError(
        'Unknown error occurred',
        0,
        'Unknown Error',
        error
      );
    }
  }

  /**
   * Download a file from the API (returns raw Response for blob handling)
   * Useful for endpoints that return binary data (Excel, PDF, etc.)
   */
  async downloadFile(
    endpoint: string,
    config?: RequestConfig
  ): Promise<Response> {
    try {
      const backend = config?.backend || 'main';
      const url = this.buildUrl(endpoint, backend);
      const headers = await this.getHeaders(config);
      // Remove Content-Type for download requests (not sending JSON body)
      delete headers['Content-Type'];

      const response = await fetch(url, {
        ...config,
        method: 'GET',
        headers,
      });

      if (!response.ok) {
        let errorDetail = response.statusText;
        try {
          const responseText = await response.text();
          try {
            const errorData = JSON.parse(responseText);
            if (errorData.detail) {
              errorDetail = typeof errorData.detail === 'string'
                ? errorData.detail
                : JSON.stringify(errorData.detail);
            } else if (errorData.message) {
              errorDetail = errorData.message;
            }
          } catch {
            errorDetail = responseText || response.statusText;
          }
        } catch {
          errorDetail = response.statusText;
        }
        throw new ApiError(
          errorDetail,
          response.status,
          response.statusText,
          errorDetail
        );
      }

      return response;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      if (error instanceof Error) {
        throw new ApiError(
          `Download error: ${error.message}`,
          0,
          'Download Error',
          error
        );
      }
      throw new ApiError(
        'Unknown error occurred during download',
        0,
        'Unknown Error',
        error
      );
    }
  }

  /**
   * Get the base URL (useful for constructing URLs manually if needed)
   */
  getBaseUrl(): string {
    return this.baseUrl;
  }
}

// Export the class for creating instances with different base URLs
export { ApiClient };

// Export a singleton instance (default export uses VITE_API_USERS_BASE_URL)
export const apiClient = new ApiClient();
export default apiClient;

