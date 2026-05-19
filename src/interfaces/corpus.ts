export interface Corpus {
    corpus_id: string
    organization_id: string
    user_id: string //corpus creator
    name: string
    description: string
    created_at: string
    updated_at: string
    is_active: boolean
    user_name?: string
    documents_count?: number
    hash_token?: string
}

export interface DocumentSummary {
    document_id: string
    title?: string
    url?: string
    page_number?: number
    publishing_date?: string
    status_flag?: string
    status_title?: string
    comment?: string
    is_active?: boolean
}

export interface StatusDocuments {
    status: string
    documents: DocumentSummary[]
}

export interface IngestionReport {
    ingestion_id: string
    corpus_id: string
    corpus_name: string
    ingestion_date?: string
    ingested_by?: string
    documents: StatusDocuments[]
}