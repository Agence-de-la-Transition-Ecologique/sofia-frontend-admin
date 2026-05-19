// Mock for api-client - provides a mock API client for tests
export class ApiError extends Error {
    status: number
    statusText: string
    data?: unknown

    constructor(message: string, status: number, statusText: string, data?: unknown) {
        super(message)
        this.name = 'ApiError'
        this.status = status
        this.statusText = statusText
        this.data = data
    }
}

// Mock ApiClient class constructor
export class ApiClient {
    private baseUrl: string

    constructor(baseUrlEnvKey?: string) {
        this.baseUrl = baseUrlEnvKey || 'http://localhost:8000'
    }

    async get<T = any>(_endpoint: string, _config?: any): Promise<{ data: T; status: number; statusText: string }> {
        return Promise.resolve({ data: {} as T, status: 200, statusText: 'OK' })
    }

    async post<T = any>(_endpoint: string, _data?: any, _config?: any): Promise<{ data: T; status: number; statusText: string }> {
        return Promise.resolve({ data: {} as T, status: 200, statusText: 'OK' })
    }

    async put<T = any>(_endpoint: string, _data?: any, _config?: any): Promise<{ data: T; status: number; statusText: string }> {
        return Promise.resolve({ data: {} as T, status: 200, statusText: 'OK' })
    }

    async delete<T = any>(_endpoint: string, _config?: any): Promise<{ data: T; status: number; statusText: string }> {
        return Promise.resolve({ data: {} as T, status: 200, statusText: 'OK' })
    }

    async patch<T = any>(_endpoint: string, _data?: any, _config?: any): Promise<{ data: T; status: number; statusText: string }> {
        return Promise.resolve({ data: {} as T, status: 200, statusText: 'OK' })
    }

    getBaseUrl(): string {
        return this.baseUrl
    }
}

const mockApiClient = new ApiClient()

export default mockApiClient

