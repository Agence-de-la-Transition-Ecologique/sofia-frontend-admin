import apiClient, { ApiError } from './api-client'
import type { Corpus } from '@/interfaces/corpus'

/**
 * Corpus Service
 */
class CorpusService {
  private readonly baseEndpoint = 'corpus'

  /**
   * Get all corpuses
   */
  async getAll(): Promise<Corpus[]> {
    try {
      // Endpoint needs trailing slash: /api/v2/corpus/
      const response = await apiClient.get<{ items: Corpus[]; total_count: number } | Corpus[]>(`${this.baseEndpoint}/`)
      
      // Handle new API format: { items: Corpus[], total_count: number }
      if (response.data && typeof response.data === 'object' && 'items' in response.data && 'total_count' in response.data) {
        return response.data.items
      }
      // Handle legacy array format: Corpus[]
      if (Array.isArray(response.data)) {
        return response.data
      }
      // Fallback
      return []
    } catch (error) {
      if (error instanceof ApiError) {
        console.error('[CorpusService] Failed to fetch corpuses:', error)
        throw error
      }
      throw error
    }
  }

  /**
   * Get a single corpus by ID
   */
  async getById(id: string): Promise<Corpus> {
    try {
      const response = await apiClient.get<Corpus>(`${this.baseEndpoint}/${id}`)
      return response.data
    } catch (error) {
      if (error instanceof ApiError) {
        console.error(`[CorpusService] Failed to fetch corpus ${id}:`, error)
        throw error
      }
      throw error
    }
  }

  /**
   * Create a new corpus
   */
  async create(payload: { name: string; description: string; organization_id: string }): Promise<Corpus> {
    try {
      const response = await apiClient.post<Corpus>(`${this.baseEndpoint}/`, payload)
      return response.data
    } catch (error) {
      if (error instanceof ApiError) {
        console.error('[CorpusService] Failed to create corpus:', error)
        throw error
      }
      throw error
    }
  }

  /**
   * Update an existing corpus
   */
  async update(id: string, payload: { name: string; description: string }): Promise<Corpus> {
    try {
      const response = await apiClient.put<Corpus>(`${this.baseEndpoint}/${id}`, payload)
      return response.data
    } catch (error) {
      if (error instanceof ApiError) {
        console.error(`[CorpusService] Failed to update corpus ${id}:`, error)
        throw error
      }
      throw error
    }
  }

  /**
   * Delete a corpus
   */
  async delete(id: string): Promise<void> {
    try {
      await apiClient.delete(`${this.baseEndpoint}/${id}`)
    } catch (error) {
      if (error instanceof ApiError) {
        console.error(`[CorpusService] Failed to delete corpus ${id}:`, error)
        throw error
      }
      throw error
    }
  }

}

// Export a singleton instance
export const corpusService = new CorpusService()
export default corpusService

