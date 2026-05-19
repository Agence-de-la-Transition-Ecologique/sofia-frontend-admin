import apiClient, { ApiError } from './api-client'
import type { Domain } from '@/interfaces/domain'

// Create domain payload
export interface CreateDomainPayload {
    domain_name: string
    org_id: string
}

// Re-export interface for convenience
export type { Domain }

/**
 * Domains Service
 * Handles domain-related API calls
 */
class DomainsService {
  private readonly baseEndpoint = 'domains'

  /**
   * Get all domains, optionally filtered by org_id with pagination
   */
  async getDomains(orgId?: string, options?: { skip?: number; limit?: number; sort_by?: string; sort_order?: 'asc' | 'desc' }): Promise<{ domains: Domain[]; total: number }> {
    try {
      const params = new URLSearchParams()
      if (orgId) {
        params.append('org_id', orgId)
      }
      if (options?.skip !== undefined) {
        params.append('skip', options.skip.toString())
      }
      if (options?.limit !== undefined) {
        params.append('limit', options.limit.toString())
      }
      if (options?.sort_by) {
        params.append('sort_by', options.sort_by)
      }
      if (options?.sort_order) {
        params.append('sort_order', options.sort_order)
      }

      const queryString = params.toString()
      const endpoint = queryString ? `${this.baseEndpoint}/?${queryString}` : `${this.baseEndpoint}/`
      const response = await apiClient.get<{ items: Domain[]; total_count: number }>(endpoint)

      // New API format: { items: Domain[], total_count: number }
      return { domains: response.data.items, total: response.data.total_count }
    } catch (error) {
      if (error instanceof ApiError) {
        console.error('[DomainsService] Failed to fetch domains:', error)
        throw error
      }
      throw error
    }
  }

  /**
   * Get a single domain by ID
   */
  async getDomainById(id: string): Promise<Domain> {
    try {
      const response = await apiClient.get<Domain>(`${this.baseEndpoint}/${id}`)
      return response.data
    } catch (error) {
      if (error instanceof ApiError) {
        console.error(`[DomainsService] Failed to fetch domain ${id}:`, error)
        throw error
      }
      throw error
    }
  }

  /**
   * Create a new domain
   */
  async createDomain(payload: CreateDomainPayload): Promise<Domain> {
    try {
      const response = await apiClient.post<Domain>(`${this.baseEndpoint}/`, payload)
      return response.data
    } catch (error) {
      if (error instanceof ApiError) {
        console.error('[DomainsService] Failed to create domain:', error)
        throw error
      }
      throw error
    }
  }

  /**
   * Delete a domain
   */
  async deleteDomain(id: string): Promise<void> {
    try {
      await apiClient.delete(`${this.baseEndpoint}/${id}`)
    } catch (error) {
      if (error instanceof ApiError) {
        console.error(`[DomainsService] Failed to delete domain ${id}:`, error)
        throw error
      }
      throw error
    }
  }
}

// Export a singleton instance
export const domainsService = new DomainsService()
export default domainsService

