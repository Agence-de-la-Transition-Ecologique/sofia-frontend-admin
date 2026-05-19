import apiClient, { ApiError } from './api-client'
import type { IngestionReport } from '@/interfaces/corpus'

/**
 * SSE Event types for upload progress
 */
export interface SSEEvent {
  step:
    | 'batch_start'
    | 'excel_uploaded'
    | 'batch_created'
    | 'document_start'
    | 'document_processed'
    | 'document_uploaded'
    | 'document_error'
    | 'processing_complete'
    | 'checking_duplicates'
    | 'duplicates_found'
    | 'batch_complete'
    | 'error'
  message: string
  total_documents?: number
  success_count?: number
  warning_count?: number
  error_count?: number
  ingestion_id?: string
}

/**
 * Ingestion Batch interface
 * Represents a single ingestion batch
 */
export interface IngestionBatch {
  ingestion_id: string
  ingestion_status: string
  corpus_id: string
  corpus_name: string
  user_id: string
  ingested_by: string
  validated_by: string
  validated_at: string
  excel_path: string
  created_at: string
  updated_at: string
  document_count: number
}

/**
 * Ingestion Service
 * Handles all ingestion-related API calls
 */
class IngestionService {
  private readonly baseEndpoint = 'chatbot/ingestions'

  /**
   * List ingestion batches with pagination and optional filters
   */
  async getPaginated(options: {
    organizationIds?: string[]
    skip?: number
    limit?: number
    ingestion_status?: string
    api_managed_only?: boolean
  }): Promise<{ items: IngestionBatch[]; total_count: number }> {
    const params = new URLSearchParams()
    if (options.organizationIds?.length) {
      for (const id of options.organizationIds) {
        params.append('organization_ids', id)
      }
    }
    if (options.skip !== undefined) params.set('skip', String(options.skip))
    if (options.limit !== undefined) params.set('limit', String(options.limit))
    if (options.ingestion_status) params.set('ingestion_status', options.ingestion_status)
    if (options.api_managed_only !== undefined) params.set('api_managed_only', String(options.api_managed_only))
    const query = params.toString()
    const endpoint = query ? `${this.baseEndpoint}/?${query}` : `${this.baseEndpoint}/`
    try {
      const response = await apiClient.get<{ items: IngestionBatch[]; total_count: number }>(endpoint, { backend: 'main' })
      return response.data
    } catch (error) {
      if (error instanceof ApiError) {
        console.error('[IngestionService] Failed to fetch ingestion batches:', error)
        throw error
      }
      throw error
    }
  }

  /**
   * List all ingestion batches (legacy, no pagination)
   * @param organizationIds - Optional array of organization IDs to filter by
   * @returns Array of ingestion batches
   */
  async getAll(organizationIds?: string[]): Promise<IngestionBatch[]> {
    try {
      const params = new URLSearchParams()
      if (organizationIds?.length) {
        for (const id of organizationIds) {
          params.append('organization_ids', id)
        }
      }
      const query = params.toString()
      const endpoint = query
        ? `${this.baseEndpoint}/?${query}`
        : `${this.baseEndpoint}/`
      const response = await apiClient.get<{ items: IngestionBatch[]; total_count: number } | IngestionBatch[]>(endpoint, { backend: 'main' })
      
      if (response.data && typeof response.data === 'object' && 'items' in response.data && 'total_count' in response.data) {
        return response.data.items
      }
      if (Array.isArray(response.data)) {
        return response.data
      }
      return []
    } catch (error) {
      if (error instanceof ApiError) {
        console.error('[IngestionService] Failed to fetch ingestion batches:', error)
        throw error
      }
      throw error
    }
  }

  /**
   * Get a single ingestion batch by ID
   * @param ingestionId - The ingestion batch ID
   * @returns Ingestion batch details
   */
  async getById(ingestionId: string): Promise<IngestionBatch> {
    try {
      const response = await apiClient.get<IngestionBatch>(
        `${this.baseEndpoint}/${ingestionId}`,
        { backend: 'main' }
      )
      return response.data
    } catch (error) {
      if (error instanceof ApiError) {
        console.error(`[IngestionService] Failed to fetch ingestion batch ${ingestionId}:`, error)
        throw error
      }
      throw error
    }
  }

  /**
   * Get all document logs for an ingestion
   * @param ingestionId - The ingestion batch ID
   * @returns Array of document summaries with their status
   */
  async getDocuments(ingestionId: string): Promise<IngestionReport['documents']> {
    try {
      const response = await apiClient.get<IngestionReport['documents']>(
        `${this.baseEndpoint}/${ingestionId}/documents`,
        { backend: 'main' }
      )
      return response.data
    } catch (error) {
      if (error instanceof ApiError) {
        console.error(`[IngestionService] Failed to fetch documents for ingestion ${ingestionId}:`, error)
        throw error
      }
      throw error
    }
  }

  /**
   * Get report for a single ingestion
   * @param ingestionId - The ingestion batch ID
   * @returns Ingestion report with documents grouped by status
   */
  async getReport(ingestionId: string): Promise<IngestionReport> {
    try {
      const response = await apiClient.get<IngestionReport>(
        `${this.baseEndpoint}/${ingestionId}/report`,
        { backend: 'main' }
      )
      return response.data
    } catch (error) {
      if (error instanceof ApiError) {
        console.error(`[IngestionService] Failed to fetch report for ingestion ${ingestionId}:`, error)
        throw error
      }
      throw error
    }
  }

  /**
   * Get ingestion reports for a corpus
   * Route: GET /api/v2/chatbot/ingestions/reports?corpus_id={corpus_id}
   * @param corpusId - The corpus ID
   * @returns Array of ingestion reports
   */
  async getReports(corpusId: string): Promise<IngestionReport[]> {
    try {
      const response = await apiClient.get<IngestionReport[]>(
        `${this.baseEndpoint}/reports?corpus_id=${encodeURIComponent(corpusId)}`,
        { backend: 'main' }
      )
      return response.data
    } catch (error) {
      if (error instanceof ApiError) {
        console.error(`[IngestionService] Failed to fetch reports for corpus ${corpusId}:`, error)
        throw error
      }
      throw error
    }
  }

  /**
   * Upload Excel file to ingest multiple documents
   * Returns an async generator that yields SSE events
   * Route: POST /api/v2/chatbot/ingestions/{corpus_id}/upload-excel
   * @param corpusId - The corpus ID (path parameter)
   * @param file - The Excel file to upload
   * @param options - Upload options (parser_name, ignore_cache, sheet_name)
   */
  async *uploadExcel(
    corpusId: string,
    file: File,
    options?: {
      parser_name?: 'mistral' | 'pypdf'
      ignore_cache?: boolean
      sheet_name?: string
    }
  ): AsyncGenerator<SSEEvent, void, unknown> {
    // Create FormData
    const formData = new FormData()
    formData.append('file', file)
    if (options?.parser_name) {
      formData.append('parser_name', options.parser_name)
    }
    if (options?.ignore_cache !== undefined) {
      formData.append('ignore_cache', String(options.ignore_cache))
    }
    if (options?.sheet_name) {
      formData.append('sheet_name', options.sheet_name)
    }

    // Route: POST /api/v2/chatbot/ingestions/{corpus_id}/upload-excel
    // corpus_id is a path parameter, not in form data
    const response = await apiClient.uploadFile(
      `${this.baseEndpoint}/${encodeURIComponent(corpusId)}/upload-excel`,
      formData,
      { backend: 'main' }
    )

    if (!response.ok) {
      let errorDetail = response.statusText
      try {
        // Read response as text first (can only read body once)
        const responseText = await response.text()
        
        // Try to parse as JSON
        try {
          const errorData = JSON.parse(responseText)
          // Extract detail field from API error response
          if (errorData.detail) {
            errorDetail = typeof errorData.detail === 'string' 
              ? errorData.detail 
              : JSON.stringify(errorData.detail)
          } else if (errorData.message) {
            errorDetail = errorData.message
          }
        } catch {
          // If JSON parsing fails, use the text as-is
          errorDetail = responseText || response.statusText
        }
      } catch {
        // If reading response fails, use status text
        errorDetail = response.statusText
      }
      throw new ApiError(
        errorDetail,
        response.status,
        response.statusText,
        errorDetail
      )
    }

    // Check if response is SSE
    const contentType = response.headers.get('content-type')
    if (!contentType?.includes('text/event-stream')) {
      throw new Error('Expected Server-Sent Events stream, but received different content type')
    }

    // Read SSE stream
    const reader = response.body?.getReader()
    if (!reader) {
      throw new Error('Response body is not readable')
    }

    const decoder = new TextDecoder()
    let buffer = ''

    try {
      while (true) {
        const { done, value } = await reader.read()
        
        if (done) {
          break
        }

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || '' // Keep incomplete line in buffer

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6)) as SSEEvent
              yield data
            } catch (error) {
              console.error('[IngestionService] Failed to parse SSE event:', error, line)
            }
          }
        }
      }

      // Process remaining buffer
      if (buffer.trim()) {
        const lines = buffer.split('\n')
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6)) as SSEEvent
              yield data
            } catch (error) {
              console.error('[IngestionService] Failed to parse SSE event:', error, line)
            }
          }
        }
      }
    } finally {
      reader.releaseLock()
    }
  }
}

// Export a singleton instance
export const ingestionService = new IngestionService()
export default ingestionService

