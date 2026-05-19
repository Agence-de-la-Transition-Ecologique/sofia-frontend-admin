// Mock for documents-service
import type { Document } from '@/interfaces/document'

const mockDocuments: Document[] = [
    {
        document_id: 'doc-1',
        document_id_agence: 'agence-1',
        title: 'Document 1',
        publishing_date: '2024-01-01T00:00:00Z',
        collection: 'Collection 1',
        author: 'Author 1',
        document_type: 'Type 1',
        geo: 'France',
        created_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(), // 10 days ago
        updated_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        page_number: 10
    },
    {
        document_id: 'doc-2',
        document_id_agence: 'agence-2',
        title: 'Document 2',
        publishing_date: '2023-01-01T00:00:00Z',
        collection: 'Collection 2',
        author: 'Author 2',
        document_type: 'Type 2',
        geo: 'Belgium',
        created_at: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000).toISOString(), // 35 days ago (not new)
        updated_at: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000).toISOString(),
        page_number: 20
    },
    {
        document_id: 'doc-3',
        document_id_agence: 'agence-3',
        title: 'Document 3',
        publishing_date: '2022-01-01T00:00:00Z',
        collection: 'Collection 1',
        author: 'Author 3',
        document_type: 'Type 1',
        geo: 'France',
        created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days ago (new)
        updated_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        page_number: 15
    }
]

const mockService = {
    getByCorpusId: jest.fn((corpusId: string) => {
        const filteredDocs = mockDocuments.filter(doc => doc.corpus_id === corpusId || true)
        return Promise.resolve({ documents: filteredDocs, total: filteredDocs.length })
    }),
    getById: jest.fn((id: string) => {
        const doc = mockDocuments.find(d => d.document_id === id)
        if (!doc) throw new Error(`Document ${id} not found`)
        return Promise.resolve(doc)
    }),
        search: jest.fn((q: string, _corpusId: string) => {
            const query = q.toLowerCase()
            return Promise.resolve(
                mockDocuments.filter(doc =>
                    doc.title?.toLowerCase().includes(query) ||
                    doc.author?.toLowerCase().includes(query) ||
                    doc.collection?.toLowerCase().includes(query)
                )
            )
        }),
        uploadExcel: jest.fn(async function* (_corpusId: string, _file: File, _options?: any) {
            yield { step: 'batch_start', message: 'Starting batch', total_documents: 5 }
            yield { step: 'document_start', message: 'Processing doc-1' }
            yield { step: 'document_processed', message: 'Processed doc-1' }
            yield { step: 'document_uploaded', message: 'Uploaded doc-1' }
            yield { step: 'document_start', message: 'Processing doc-2' }
            yield { step: 'document_processed', message: 'Processed doc-2' }
            yield { step: 'document_uploaded', message: 'Uploaded doc-2' }
            yield { step: 'document_error', message: 'Missing URL for doc-3' }
            yield { step: 'document_start', message: 'Processing doc-4' }
            yield { step: 'document_processed', message: 'Processed doc-4' }
            yield { step: 'document_uploaded', message: 'Uploaded doc-4' }
            yield { step: 'document_start', message: 'Processing doc-5' }
            yield { step: 'document_processed', message: 'Processed doc-5' }
            yield { step: 'document_uploaded', message: 'Uploaded doc-5' }
            yield { step: 'processing_complete', message: 'Processing complete', success_count: 4, error_count: 1 }
            yield { step: 'batch_complete', message: 'Batch complete', success_count: 4, error_count: 1, total_documents: 5 }
        })
}

export default mockService
export const documentsService = mockService

