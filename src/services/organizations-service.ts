import apiClient, { ApiError } from './api-client'
import type { Organization, OrganizationDetail } from '@/interfaces/organization'


export interface CreateOrganizationPayload {
  organization_name: string
  product_owners: string[]
}

/**
 * Organizations Service
 */
class OrganizationsService {
  private readonly baseEndpoint = 'organizations'

  /**
   * Get all organizations
   */
  async getAll(): Promise<Organization[]> {
    try {
      // Endpoint needs trailing slash: /api/v2/organizations/
      const response = await apiClient.get<{ items: Organization[]; total_count: number } | Organization[]>(`${this.baseEndpoint}/`)
      
      // Handle new API format: { items: Organization[], total_count: number }
      if (response.data && typeof response.data === 'object' && 'items' in response.data && 'total_count' in response.data) {
        return response.data.items
      }
      // Handle legacy array format: Organization[]
      if (Array.isArray(response.data)) {
        return response.data
      }
      // Fallback
      return []
    } catch (error) {
      if (error instanceof ApiError) {
        console.error('[OrganizationsService] Failed to fetch organizations:', error)
        throw error
      }
      throw error
    }
  }

    /**
   * Get all organizations
   */
    async getAllWithDetails(): Promise<OrganizationDetail[]> {
      try {
        // Endpoint needs trailing slash: /api/v2/organizations/
        const response = await apiClient.get<{ items: OrganizationDetail[]; total_count: number } | OrganizationDetail[]>(`${this.baseEndpoint}/detail`)
        
        // Handle new API format: { items: Organization[], total_count: number }
        if (response.data && typeof response.data === 'object' && 'items' in response.data && 'total_count' in response.data) {
          return response.data.items
        }
        // Handle legacy array format: OrganizationDetail[]
        if (Array.isArray(response.data)) {
          return response.data
        }
        // Fallback
        return []
      } catch (error) {
        if (error instanceof ApiError) {
          console.error('[OrganizationsService] Failed to fetch organizations:', error)
          throw error
        }
        throw error
      }
    }

  /**
   * Get a single organization by ID
   */
  async getById(id: string): Promise<Organization> {
    try {
      const response = await apiClient.get<Organization>(`${this.baseEndpoint}/${id}`)
      return response.data
    } catch (error) {
      if (error instanceof ApiError) {
        console.error(`[OrganizationsService] Failed to fetch organization ${id}:`, error)
        throw error
      }
      throw error
    }
  }

  /**
   * Create a new organization
   */
  async create(payload: CreateOrganizationPayload): Promise<Organization> {
    try {
      const response = await apiClient.post<Organization>(`${this.baseEndpoint}/`, payload)
      return response.data
    } catch (error) {
      if (error instanceof ApiError) {
        console.error('[OrganizationsService] Failed to create organization:', error)
        throw error
      }
      throw error
    }
  }
}

// Export a singleton instance
export const organizationsService = new OrganizationsService()
export default organizationsService

