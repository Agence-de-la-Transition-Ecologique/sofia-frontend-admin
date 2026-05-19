import apiClient, { ApiError } from './api-client'
import type { Document } from '@/interfaces/document'

export interface RefreshDocumentResponse {
  success: boolean
  message: string
  document?: Document
}

export interface BulkRefreshItem {
  document_id: string
  message: string
}

export interface BulkRefreshResponse {
  refreshed: BulkRefreshItem[]
  failed: BulkRefreshItem[]
  not_found: string[]
  skipped: BulkRefreshItem[]
}

/**
 * Documents Service
 */
class DocumentsService {
  private readonly baseEndpoint = 'chatbot/documents'

  /**
   * Get all documents for a corpus with pagination
   */
  async getByCorpusId(
    corpusId: string,
    options?: { skip?: number; limit?: number; sort_by?: string; sort_order?: 'asc' | 'desc' }
  ): Promise<{ documents: Document[]; total: number }> {
    try {
      const params = new URLSearchParams({ corpus_id: corpusId })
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

      const response = await apiClient.get<{ items: Document[]; total_count: number }>(
        `${this.baseEndpoint}/?${params.toString()}`,
        { backend: 'main' }
      )

      // New API format: { items: Document[], total_count: number }
      return { documents: response.data.items, total: response.data.total_count }
    } catch (error) {
      if (error instanceof ApiError) {
        console.error(`[DocumentsService] Failed to fetch documents for corpus ${corpusId}:`, error)
        throw error
      }
      throw error
    }
  }

  /**
   * Get a single document by ID
   */
  async getById(id: string): Promise<Document> {
    try {
      const response = await apiClient.get<Document>(`${this.baseEndpoint}/${id}`, { backend: 'main' })
      return response.data
    } catch (error) {
      if (error instanceof ApiError) {
        console.error(`[DocumentsService] Failed to fetch document ${id}:`, error)
        throw error
      }
      throw error
    }
  }

  /**
   * Search documents by query and corpus ID
   */
  async search(q: string, corpusId: string): Promise<Document[]> {
    try {
      const response = await apiClient.get<Document[]>(
        `${this.baseEndpoint}/search?q=${encodeURIComponent(q)}&corpus_id=${encodeURIComponent(corpusId)}`,
        { backend: 'main' }
      )
      return response.data
    } catch (error) {
      if (error instanceof ApiError) {
        console.error(`[DocumentsService] Failed to search documents with query "${q}" for corpus ${corpusId}:`, error)
        throw error
      }
      throw error
    }
  }

  /**
   * Delete a document by ID
   * @param mode - 'soft' (default) or 'hard' for permanent deletion
   */
  async delete(id: string, mode: 'soft' | 'hard' = 'soft'): Promise<void> {
    try {
      const endpoint = mode === 'hard'
        ? `${this.baseEndpoint}/${id}?mode=hard`
        : `${this.baseEndpoint}/${id}`
      await apiClient.delete(endpoint, { backend: 'main' })
    } catch (error) {
      if (error instanceof ApiError) {
        console.error(`[DocumentsService] Failed to delete document ${id}:`, error)
        throw error
      }
      throw error
    }
  }

  /**
   * Export documents of a corpus as an Excel file (downloaded from backend)
   * Calls GET /chatbot/documents/export?corpus_id={corpusId}
   */
  async exportToExcel(corpusId: string, corpusName?: string): Promise<void> {
    try {
      const response = await apiClient.downloadFile(
        `${this.baseEndpoint}/export?corpus_id=${encodeURIComponent(corpusId)}`,
        { backend: 'main' }
      )

      const blob = await response.blob()

      // Extract filename from Content-Disposition header or build a default one
      let fileName = `Export_Documents_${corpusName ?? corpusId}.xlsx`
      const contentDisposition = response.headers.get('Content-Disposition')
      if (contentDisposition) {
        const match = contentDisposition.match(/filename\*?=(?:UTF-8''|"?)([^";]+)"?/i)
        if (match?.[1]) {
          fileName = decodeURIComponent(match[1])
        }
      }

      // Trigger browser download
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = fileName
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch (error) {
      if (error instanceof ApiError) {
        console.error(`[DocumentsService] Failed to export documents for corpus ${corpusId}:`, error)
        throw error
      }
      throw error
    }
  }

  async restore(id: string): Promise<void> {
    try {
      await apiClient.post(`${this.baseEndpoint}/${id}/restore`, undefined, { backend: 'main' })
    } catch (error) {
      if (error instanceof ApiError) {
        console.error(`[DocumentsService] Failed to restore document ${id}:`, error)
        throw error
      }
      throw error
    }
  }

    /**
   * Delete a bulk of documents by IDs
   */
    async deleteBulk(payload: { document_ids: string[] }): Promise<void> {
      try {
        await apiClient.delete(`${this.baseEndpoint}/bulk`, { backend: 'main' }, payload)
      } catch (error) {
        if (error instanceof ApiError) {
          console.error(`[DocumentsService] Failed to delete documents with ids: ${payload.document_ids.join(', ')}:`, error)
          throw error
        }
        throw error
      }
    }

  /**
   * Refresh a single document by ID
   */
  async refresh(id: string): Promise<RefreshDocumentResponse> {
    try {
      const response = await apiClient.post<RefreshDocumentResponse>(
        `${this.baseEndpoint}/${id}/refresh`, undefined, { backend: 'main' }
      )
      return response.data
    } catch (error) {
      if (error instanceof ApiError) {
        console.error(`[DocumentsService] Failed to refresh document ${id}:`, error)
        throw error
      }
      throw error
    }
  }

  /**
   * Refresh a bulk of documents by IDs
   */
  async refreshBulk(payload: { document_ids: string[] }): Promise<BulkRefreshResponse> {
    try {
      const response = await apiClient.post<BulkRefreshResponse>(
        `${this.baseEndpoint}/bulk/refresh`, payload, { backend: 'main' }
      )
      return response.data
    } catch (error) {
      if (error instanceof ApiError) {
        console.error(`[DocumentsService] Failed to refresh documents with ids: ${payload.document_ids.join(', ')}:`, error)
        throw error
      }
      throw error
    }
  }
}

// Export a singleton instance
export const documentsService = new DocumentsService()
export default documentsService

