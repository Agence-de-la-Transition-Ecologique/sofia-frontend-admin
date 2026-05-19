import apiClient, { ApiError } from './api-client'

/**
 * Request body for documentary search
 */
export interface DocumentarySearchRequest {
  query: string
  page?: number
  page_size?: number
  collection_name?: string | null
  filters?: {
    date?: [number, number] | null
    corpus_id?: string[] | null
  }
}

/**
 * Document metadata included in search results
 */
export interface DocumentMetadata {
  title?: string
  author?: string
  corpus_name?: string
  document_id: string
  corpus_id: string
  collection?: string
  document_type?: string
  geo?: string
  publishing_date?: string
  page_number?: number
  url?: string
  [key: string]: unknown
}

/**
 * Chunk metadata from search results
 */
export interface ChunkMetadata {
  name: string
  page_number: number
  document_id: string
  corpus_id: string
  title: string
}

/**
 * Chunk from search results
 */
export interface SearchChunk {
  id: string
  chunk_hash: string
  content: string
  variant: 'text'
  metadata: ChunkMetadata
  labels: Record<string, string>
  relevance_score: number
}

/**
 * Search result document
 */
export interface SearchResultDocument {
  document_id: string
  total_score: number
  score_audit_trail: number[]
  chunks: SearchChunk[]
  metadata: DocumentMetadata
}

/**
 * Documentary search response (paginated)
 */
export interface DocumentarySearchResponse {
  search_id: string
  results: SearchResultDocument[]
  page: number
  page_size: number
  total_results: number
  total_pages: number
  expires_at: string
  initial_query: string
  query_with_acronyms_meaning: string
  reformulated_query: string
}

/**
 * Error thrown when search cache has expired (410 Gone)
 */
export class SearchExpiredError extends Error {
  constructor(message = 'Search cache has expired') {
    super(message)
    this.name = 'SearchExpiredError'
  }
}

/**
 * Documentary Search Service
 */
class DocumentarySearchService {
  private readonly baseEndpoint = 'chatbot/documentary-search'

  /**
   * Search documents with server-side pagination
   * @param query - The search query string
   * @param options - Search options including pagination and filters
   * @returns Paginated search response with search_id for navigation
   */
  async search(
    query: string,
    options?: {
      page?: number
      page_size?: number
      corpus_id?: string[]
      date?: [number, number]
      collection_name?: string
    }
  ): Promise<DocumentarySearchResponse> {
    try {
      const requestBody: DocumentarySearchRequest = {
        query
      }

      // Add pagination if provided
      if (options?.page !== undefined) {
        requestBody.page = options.page
      }
      if (options?.page_size !== undefined) {
        requestBody.page_size = options.page_size
      }

      // Add collection_name if provided
      if (options?.collection_name) {
        requestBody.collection_name = options.collection_name
      }

      // Build filters only if there are actual filter values
      // Note: date is required when filters is present, so always include it
      const hasFilters = options?.corpus_id || options?.date
      if (hasFilters) {
        requestBody.filters = {
          date: options?.date ?? null,
          corpus_id: options?.corpus_id ?? null
        }
      }

      const response = await apiClient.post<DocumentarySearchResponse>(
        `${this.baseEndpoint}/search`,
        requestBody,
        { backend: 'main' }
      )

      return response.data
    } catch (error) {
      if (error instanceof ApiError) {
        console.error(`[DocumentarySearchService] Failed to search with query "${query}":`, error)
        throw error
      }
      throw error
    }
  }

  /**
   * Get a specific page of search results using search_id
   * @param searchId - The search_id from initial search
   * @param page - Page number to retrieve
   * @param pageSize - Number of results per page
   * @returns Paginated search response
   * @throws SearchExpiredError if cache has expired (410 Gone)
   */
  async getPage(
    searchId: string,
    page: number,
    pageSize: number = 10
  ): Promise<DocumentarySearchResponse> {
    try {
      const response = await apiClient.get<DocumentarySearchResponse>(
        `${this.baseEndpoint}/search/${searchId}?page=${page}&page_size=${pageSize}`,
        { backend: 'main' }
      )

      return response.data
    } catch (error) {
      if (error instanceof ApiError && error.status === 410) {
        throw new SearchExpiredError()
      }
      if (error instanceof ApiError) {
        console.error(`[DocumentarySearchService] Failed to get page ${page} for search ${searchId}:`, error)
        throw error
      }
      throw error
    }
  }

  /**
   * Persist a search (replaces the old /save endpoint)
   * @param searchId - The search_id to persist
   */
  async persist(searchId: string): Promise<void> {
    try {
      await apiClient.post(
        `${this.baseEndpoint}/${searchId}/persist`,
        undefined,
        { backend: 'main' }
      )
    } catch (error) {
      if (error instanceof ApiError && error.status === 410) {
        throw new SearchExpiredError()
      }
      if (error instanceof ApiError) {
        console.error(`[DocumentarySearchService] Failed to persist search ${searchId}:`, error)
        throw error
      }
      throw error
    }
  }
}

// Export a singleton instance
export const documentarySearchService = new DocumentarySearchService()
export default documentarySearchService

