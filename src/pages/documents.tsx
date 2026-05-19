import { useState, useEffect, useMemo, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Alert } from '@codegouvfr/react-dsfr/Alert'
import { Tooltip } from '@codegouvfr/react-dsfr/Tooltip'
import { Badge } from '@codegouvfr/react-dsfr/Badge'
import { Tag } from '@codegouvfr/react-dsfr/Tag'
import { Input } from '@codegouvfr/react-dsfr/Input'
import { Button } from '@codegouvfr/react-dsfr/Button'
import { createModal } from '@codegouvfr/react-dsfr/Modal'
import { BulkImportModal, type BulkImportModalRef } from '@/components/BulkImportModal'
import { IngestionReportModal } from '@/components/IngestionReportModal'
import { Pagination } from '@/components/Pagination'
import { useAuth } from '@/contexts/AuthContext'
import documentsService from '@/services/documents-service'
import corpusService from '@/services/corpus-service'
import ingestionService from '@/services/ingestion-service'
import { formatDateOnly, getYear } from '@/lib/date-utils'
import type { Corpus } from '@/interfaces/corpus'
import type { Document } from '@/interfaces/document'
import { documentarySearchService, SearchExpiredError, type DocumentarySearchResponse } from '@/services/documentary-search-service'

type SortColumn = 'title' | 'collection' | 'document_type' | 'author' | 'geo' | 'created_at' | 'publishing_date' | 'updated_at' | 'page_number' | 'chat_retrieval_count'
type SortDirection = 'asc' | 'desc' | null

function MenuDropdown({ buttonId, onDelete, onRefresh }: { buttonId: string; onDelete: () => void; onRefresh: () => void }) {
    const menuRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const updatePosition = () => {
            const button = document.getElementById(buttonId)
            if (!button || !menuRef.current) return

            const buttonRect = button.getBoundingClientRect()
            const menu = menuRef.current

            // Position above the button, aligned to the right edge
            const top = buttonRect.top - menu.offsetHeight - 8 // 0.5rem = 8px
            const left = buttonRect.right - menu.offsetWidth

            menu.style.top = `${top}px`
            menu.style.left = `${left}px`
            menu.style.visibility = 'visible'
        }

        // Update position multiple times to ensure it's correct
        updatePosition()
        const timeout1 = setTimeout(updatePosition, 0)
        const timeout2 = setTimeout(updatePosition, 10)

        window.addEventListener('scroll', updatePosition, true)
        window.addEventListener('resize', updatePosition)

        return () => {
            clearTimeout(timeout1)
            clearTimeout(timeout2)
            window.removeEventListener('scroll', updatePosition, true)
            window.removeEventListener('resize', updatePosition)
        }
    }, [buttonId])

    return (
        <div
            ref={menuRef}
            data-menu-container
            onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
            }}
            style={{
                position: 'fixed',
                display: 'flex',
                flexDirection: 'column',
                backgroundColor: 'var(--background-default-grey)',
                border: '1px solid var(--border-default-grey)',
                borderRadius: '4px',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
                zIndex: 10000,
                minWidth: '120px',
                visibility: 'hidden'
            }}
        >
            <Button
                iconId="fr-icon-refresh-line"
                iconPosition="left"
                priority="tertiary no outline"
                onClick={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    onRefresh()
                }}
                nativeButtonProps={{
                    style: {
                        width: '100%',
                        justifyContent: 'flex-start',
                        padding: '0.75rem 1rem',
                        fontSize: '0.875rem'
                    }
                }}
            >
                Rafraîchir
            </Button>
            <Button
                iconId="fr-icon-delete-line"
                iconPosition="left"
                priority="tertiary no outline"
                onClick={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    onDelete()
                }}
                nativeButtonProps={{
                    style: {
                        width: '100%',
                        justifyContent: 'flex-start',
                        padding: '0.75rem 1rem',
                        fontSize: '0.875rem',
                        color: 'var(--text-default-error)'
                    }
                }}
            >
                Supprimer
            </Button>
        </div>
    )
}

export function Documents() {
    const { corpusId } = useParams<{ corpusId: string }>()
    const { currentUser } = useAuth()
    const [corpus, setCorpus] = useState<Corpus | null>(null)
    const [documents, setDocuments] = useState<Document[]>([])
    const [allDocuments, setAllDocuments] = useState<Document[]>([]) // Store all documents for filtering
    const [loading, setLoading] = useState(true)
    const [documentsLoading, setDocumentsLoading] = useState(true)
    const [error, setError] = useState<Error | null>(null)
    const [currentPage, setCurrentPage] = useState(1)
    const [totalDocuments, setTotalDocuments] = useState(0) // Total documents in corpus (never changes)
    const [searchTotalResults, setSearchTotalResults] = useState<number | null>(null) // Total filtered results from search
    const pageSize = 15
    const [sortColumn, setSortColumn] = useState<SortColumn | null>(null)
    const [sortDirection, setSortDirection] = useState<SortDirection>(null)
    const [searchQuery, setSearchQuery] = useState('')
    const [isSearching, setIsSearching] = useState(false)
    const [searchState, setSearchState] = useState<{
        searchId: string
        response: DocumentarySearchResponse
        currentPage: number
    } | null>(null)
    const [uploadProgress, setUploadProgress] = useState<{
        step: string
        message: string
        totalDocuments?: number
        currentDocument?: number
        successCount?: number
        errorCount?: number
    } | null>(null)
    const [uploadError, setUploadError] = useState<string | null>(null)
    const [deletionInProgress, setDeletionInProgress] = useState(false)
    const [showIngestionReport, setShowIngestionReport] = useState(false)
    const [ingestionReportData, setIngestionReportData] = useState<{
        successCount: number
        errorCount: number
        warningCount: number
        totalDocuments: number
        ingestionId?: string
    } | null>(null)
    const [openMenuId, setOpenMenuId] = useState<string | null>(null)
    const [documentToDelete, setDocumentToDelete] = useState<Document | null>(null)
    const [toastMessage, setToastMessage] = useState<{ message: string; severity: 'success' | 'error' } | null>(null)
    const [selectedDocuments, setSelectedDocuments] = useState<Set<string>>(new Set())
    const [showLeftShadow, setShowLeftShadow] = useState(false)
    const [showRightShadow, setShowRightShadow] = useState(false)
    const [isExporting, setIsExporting] = useState(false)
    const bulkImportModalRef = useRef<BulkImportModalRef>(null)
    const tableContainerRef = useRef<HTMLDivElement>(null)
    const fixedScrollbarRef = useRef<HTMLDivElement>(null)

    const deleteModal = useMemo(() => createModal({
        isOpenedByDefault: false,
        id: 'delete-document-modal'
    }), [])

    const bulkDeleteModal = useMemo(() => createModal({
        isOpenedByDefault: false,
        id: 'bulk-delete-documents-modal'
    }), [])

    // Check if user is a corpus manager for this corpus's organization
    const isCorpusManager = useMemo(() => {
        if (!currentUser?.roles || !corpus?.organization_id) return false
        return currentUser.roles.some(
            role => role.role_name === 'CORPUS_MANAGER' && role.org_id === corpus.organization_id
        )
    }, [currentUser, corpus])

    // Check if corpus is synced via API (hash_token is defined)
    const isApiSynced = useMemo(() => {
        return !!corpus?.hash_token
    }, [corpus])

    const showToast = (message: string, severity: 'success' | 'error' = 'error') => {
        setToastMessage({ message, severity })
        // Auto-dismiss after 5 seconds
        setTimeout(() => {
            setToastMessage(null)
        }, 5000)
    }

    const handleDeleteClick = (document: Document) => {
        setDocumentToDelete(document)
        setOpenMenuId(null)
        deleteModal.open()
    }

    const handleRefreshClick = async (doc: Document) => {
        setOpenMenuId(null)
        try {
            const result = await documentsService.refresh(doc.document_id)
            if (result.success) {
                showToast(result.message, 'success')
            } else {
                showToast(result.message, 'error')
            }
        } catch (error) {
            console.error('Failed to refresh document:', error)
            const errorMessage = error instanceof Error ? error.message : String(error)
            showToast(`Erreur: ${errorMessage}`, 'error')
        }
    }

    const confirmDelete = async () => {
        if (!documentToDelete || !corpusId) return

        const documentId = documentToDelete.document_id
        setDeletionInProgress(true)
        deleteModal.close()
        setDocumentToDelete(null)

        try {
            await documentsService.delete(documentId)
            showToast('Document supprimé avec succès', 'success')
            // Refresh the list with pagination
            setDocumentsLoading(true)
            // Refresh corpus to get updated documents_count
            const refreshedCorpus = await corpusService.getById(corpusId)
            setCorpus(refreshedCorpus)
            setTotalDocuments(refreshedCorpus.documents_count ?? 0)

            const skip = (currentPage - 1) * pageSize
            const result = await documentsService.getByCorpusId(corpusId, {
                skip,
                limit: pageSize,
                sort_by: sortColumn ?? undefined,
                sort_order: sortDirection ?? undefined
            })
            setAllDocuments(result.documents)
            // If we're in search mode, re-run the search to refresh results
            if (searchState) {
                await handleSearch(undefined, searchState.currentPage)
            } else {
                setDocuments(result.documents)
                // If current page becomes empty after deletion, go to previous page
                if (result.documents.length === 0 && currentPage > 1) {
                    setCurrentPage(currentPage - 1)
                }
            }
            // Reset search total when not searching
            if (!searchState) {
                setSearchTotalResults(null)
            }
        } catch (error) {
            console.error('Failed to delete document:', error)
            const errorMessage = error instanceof Error ? error.message : String(error)
            showToast(`Erreur: ${errorMessage}`, 'error')
        } finally {
            setDeletionInProgress(false)
            setDocumentsLoading(false)
        }
    }

    const cancelDelete = () => {
        setDocumentToDelete(null)
        deleteModal.close()
    }

    // Bulk selection helpers
    const toggleDocumentSelection = (documentId: string) => {
        setSelectedDocuments(prev => {
            const next = new Set(prev)
            if (next.has(documentId)) {
                next.delete(documentId)
            } else {
                next.add(documentId)
            }
            return next
        })
    }

    const toggleSelectAll = () => {
        if (selectedDocuments.size === sortedDocuments.length) {
            setSelectedDocuments(new Set())
        } else {
            setSelectedDocuments(new Set(sortedDocuments.map(doc => doc.document_id)))
        }
    }

    const handleBulkDeleteClick = () => {
        if (selectedDocuments.size === 0) return
        bulkDeleteModal.open()
    }

    const confirmBulkDelete = async () => {
        if (selectedDocuments.size === 0 || !corpusId) return

        const count = selectedDocuments.size
        const documentIds = Array.from(selectedDocuments)
        setDeletionInProgress(true)
        bulkDeleteModal.close()

        try {
            await documentsService.deleteBulk({ document_ids: documentIds })
            showToast(`${count} document${count > 1 ? 's ont été supprimés' : ' a été supprimé'}`, 'success')
            setSelectedDocuments(new Set())

            // Refresh the list
            setDocumentsLoading(true)
            const refreshedCorpus = await corpusService.getById(corpusId)
            setCorpus(refreshedCorpus)
            setTotalDocuments(refreshedCorpus.documents_count ?? 0)

            const skip = (currentPage - 1) * pageSize
            const result = await documentsService.getByCorpusId(corpusId, {
                skip,
                limit: pageSize,
                sort_by: sortColumn ?? undefined,
                sort_order: sortDirection ?? undefined
            })
            setAllDocuments(result.documents)
            if (searchState) {
                await handleSearch(undefined, searchState.currentPage)
            } else {
                setDocuments(result.documents)
                if (result.documents.length === 0 && currentPage > 1) {
                    setCurrentPage(currentPage - 1)
                }
            }
            if (!searchState) {
                setSearchTotalResults(null)
            }
        } catch (error) {
            console.error('Failed to bulk delete documents:', error)
            const errorMessage = error instanceof Error ? error.message : String(error)
            showToast(`Erreur: ${errorMessage}`, 'error')
        } finally {
            setDeletionInProgress(false)
            setDocumentsLoading(false)
        }
    }

    const cancelBulkDelete = () => {
        bulkDeleteModal.close()
    }

    const handleBulkRefresh = async () => {
        if (selectedDocuments.size === 0) return

        try {
            const result = await documentsService.refreshBulk({ document_ids: Array.from(selectedDocuments) })

            const parts: string[] = []
            if (result.refreshed.length > 0) {
                parts.push(`${result.refreshed.length} rafraîchi${result.refreshed.length > 1 ? 's' : ''}`)
            }
            if (result.skipped.length > 0) {
                parts.push(`${result.skipped.length} ignoré${result.skipped.length > 1 ? 's' : ''}`)
            }
            if (result.failed.length > 0) {
                parts.push(`${result.failed.length} en erreur`)
            }
            if (result.not_found.length > 0) {
                parts.push(`${result.not_found.length} non trouvé${result.not_found.length > 1 ? 's' : ''}`)
            }

            const hasErrors = result.failed.length > 0 || result.not_found.length > 0
            const severity = hasErrors ? (result.refreshed.length > 0 ? 'success' : 'error') : 'success'
            showToast(`Rafraîchissement : ${parts.join(', ')}`, severity)
            setSelectedDocuments(new Set())
        } catch (error) {
            console.error('Failed to bulk refresh documents:', error)
            const errorMessage = error instanceof Error ? error.message : String(error)
            showToast(`Erreur: ${errorMessage}`, 'error')
        }
    }

    // Sync scrollbar positions between table and fixed scrollbar
    useEffect(() => {
        const tableContainer = tableContainerRef.current
        const fixedScrollbar = fixedScrollbarRef.current

        if (!tableContainer || !fixedScrollbar) return

        // Update fixed scrollbar width and position to match table container
        const updateScrollbar = () => {
            const scrollbarContent = fixedScrollbar.querySelector('div') as HTMLDivElement
            if (scrollbarContent) {
                scrollbarContent.style.width = `${tableContainer.scrollWidth}px`
            }
            // Match the table container's width
            const tableRect = tableContainer.getBoundingClientRect()
            fixedScrollbar.style.width = `${tableRect.width}px`
            // Center it like the container
            const container = tableContainer.closest('.fr-container')
            if (container) {
                const containerRect = container.getBoundingClientRect()
                fixedScrollbar.style.left = `${containerRect.left}px`
            }
        }

        const updateShadowVisibility = () => {
            const scrollLeft = tableContainer.scrollLeft
            const scrollWidth = tableContainer.scrollWidth
            const clientWidth = tableContainer.clientWidth

            // Show left shadow if scrolled right
            setShowLeftShadow(scrollLeft > 0)
            // Show right shadow if not at the end
            setShowRightShadow(scrollLeft < scrollWidth - clientWidth - 1)
        }

        const syncScroll = () => {
            if (fixedScrollbar.scrollLeft !== tableContainer.scrollLeft) {
                fixedScrollbar.scrollLeft = tableContainer.scrollLeft
            }
            updateShadowVisibility()
        }

        const syncScrollReverse = () => {
            if (tableContainer.scrollLeft !== fixedScrollbar.scrollLeft) {
                tableContainer.scrollLeft = fixedScrollbar.scrollLeft
            }
            updateShadowVisibility()
        }

        // Initial update
        updateScrollbar()
        updateShadowVisibility()

        // Update on resize
        const resizeObserver = new ResizeObserver(() => {
            updateScrollbar()
            updateShadowVisibility()
        })
        resizeObserver.observe(tableContainer)

        const container = tableContainer.closest('.fr-container')
        if (container) {
            resizeObserver.observe(container)
        }

        // Sync table scroll to fixed scrollbar
        tableContainer.addEventListener('scroll', syncScroll, { passive: true })
        // Sync fixed scrollbar to table
        fixedScrollbar.addEventListener('scroll', syncScrollReverse, { passive: true })

        // Initial sync
        syncScroll()

        // Update on window resize
        const handleResize = () => {
            updateScrollbar()
            updateShadowVisibility()
        }
        window.addEventListener('resize', handleResize)

        return () => {
            resizeObserver.disconnect()
            tableContainer.removeEventListener('scroll', syncScroll)
            fixedScrollbar.removeEventListener('scroll', syncScrollReverse)
            window.removeEventListener('resize', handleResize)
        }
    }, [documents]) // Re-sync when documents change

    // Close menu when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as HTMLElement
            // Don't close if clicking on the menu or button
            if (target.closest('[data-menu-container]')) {
                return
            }
            if (openMenuId) {
                setOpenMenuId(null)
            }
        }

        if (openMenuId) {
            // Use a small delay to avoid closing immediately when opening
            const timeoutId = setTimeout(() => {
                document.addEventListener('click', handleClickOutside)
            }, 0)
            return () => {
                clearTimeout(timeoutId)
                document.removeEventListener('click', handleClickOutside)
            }
        }
    }, [openMenuId])

    // Clear selection when page, sort, or search changes
    useEffect(() => {
        setSelectedDocuments(new Set())
    }, [currentPage, sortColumn, sortDirection, searchState])

    useEffect(() => {
        const fetchData = async () => {
            if (!corpusId) return

            setLoading(true)
            setError(null)
            try {
                const corpusData = await corpusService.getById(corpusId)
                setCorpus(corpusData)

                // Use corpus.documents_count for total, or 0 if not available
                const total = corpusData.documents_count ?? 0
                setTotalDocuments(total)

                // Fetch current page
                const skip = (currentPage - 1) * pageSize
                const result = await documentsService.getByCorpusId(corpusId, {
                    skip,
                    limit: pageSize,
                    sort_by: sortColumn ?? undefined,
                    sort_order: sortDirection ?? undefined
                })

                setAllDocuments(result.documents)
                // Only update displayed documents if not in search mode
                if (!searchState) {
                    setDocuments(result.documents)
                }
            } catch (err) {
                console.error('Failed to fetch corpus, organization or documents:', err)
                setError(err instanceof Error ? err : new Error(String(err)))
            } finally {
                setLoading(false)
                setDocumentsLoading(false)
            }
        }

        fetchData()
    }, [corpusId, currentPage, sortColumn, sortDirection])

    const handleSort = (column: SortColumn) => {
        if (sortColumn === column) {
            // Cycle through: asc -> desc -> null
            if (sortDirection === 'asc') {
                setSortDirection('desc')
            } else if (sortDirection === 'desc') {
                setSortDirection(null)
                setSortColumn(null)
            } else {
                setSortDirection('asc')
            }
        } else {
            setSortColumn(column)
            setSortDirection('asc')
        }
    }

    const handleSearch = async (e?: React.FormEvent, page: number = 1) => {
        e?.preventDefault()
        if (!corpusId) return

        if (!searchQuery.trim()) {
            // If search is empty, reset to page 1 and show all documents
            setIsSearching(false)
            setSearchState(null)
            setSearchTotalResults(null)
            setCurrentPage(1)
            // Fetch first page
            const skip = 0
            const result = await documentsService.getByCorpusId(corpusId!, {
                skip,
                limit: pageSize,
                sort_by: sortColumn ?? undefined,
                sort_order: sortDirection ?? undefined
            })
            setAllDocuments(result.documents)
            setDocuments(result.documents)
            // totalDocuments should remain unchanged (it's the corpus total)
            return
        }

        setIsSearching(true)
        setDocumentsLoading(true)
        setError(null)
        try {
            const response = await documentarySearchService.search(searchQuery.trim(), {
                corpus_id: [corpusId],
                page,
                page_size: pageSize
            })
            setSearchState({
                searchId: response.search_id,
                response,
                currentPage: page
            })
            // Store the total results from search (filtered documents count)
            setSearchTotalResults(response.total_results)
            // Convert search results to Document format using metadata
            const searchDocuments: Document[] = response.results.map(result => ({
                document_id: result.document_id,
                document_id_agence: '',
                title: result.metadata.title ?? '',
                author: result.metadata.author ?? '',
                collection: result.metadata.collection ?? '',
                document_type: result.metadata.document_type ?? '',
                geo: result.metadata.geo ?? '',
                publishing_date: result.metadata.publishing_date ?? '',
                page_number: result.metadata.page_number,
                url: result.metadata.url ?? '',
                created_at: '',
                updated_at: ''
            }))
            setDocuments(searchDocuments)
        } catch (err) {
            console.error('Failed to search documents:', err)
            setError(err instanceof Error ? err : new Error(String(err)))
        } finally {
            setDocumentsLoading(false)
        }
    }

    const handleSearchPageChange = async (newPage: number) => {
        if (!searchState || !corpusId) return

        setDocumentsLoading(true)
        setError(null)
        try {
            const response = await documentarySearchService.getPage(
                searchState.searchId,
                newPage,
                pageSize
            )
            setSearchState({
                ...searchState,
                response,
                currentPage: newPage
            })
            // Update the total results from search (filtered documents count)
            setSearchTotalResults(response.total_results)
            // Convert search results to Document format using metadata
            const searchDocuments: Document[] = response.results.map(result => ({
                document_id: result.document_id,
                document_id_agence: '',
                title: result.metadata.title ?? '',
                author: result.metadata.author ?? '',
                collection: result.metadata.collection ?? '',
                document_type: result.metadata.document_type ?? '',
                geo: result.metadata.geo ?? '',
                publishing_date: result.metadata.publishing_date ?? '',
                page_number: result.metadata.page_number,
                url: result.metadata.url ?? '',
                created_at: '',
                updated_at: ''
            }))
            setDocuments(searchDocuments)
        } catch (err) {
            if (err instanceof SearchExpiredError) {
                // Cache expired, re-run the search
                console.warn('Search cache expired, re-running search')
                await handleSearch(undefined, newPage)
                return
            }
            console.error('Failed to get search page:', err)
            setError(err instanceof Error ? err : new Error(String(err)))
        } finally {
            setDocumentsLoading(false)
        }
    }

    // Helper function to check if document is new (created less than 30 days ago)
    const isNewDocument = (createdAt: string): boolean => {
        const createdDate = new Date(createdAt)
        const now = new Date()
        const diffTime = Math.abs(now.getTime() - createdDate.getTime())
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
        return diffDays <= 30
    }

    const handleBulkImportStart = async (file: File) => {
        if (!corpusId) return

        setUploadError(null)
        setUploadProgress(null)

        try {
            let processedCount = 0
            let totalDocuments = 0

            // Process SSE events - show progress during processing
            // New route: corpusId is now a path parameter
            for await (const event of ingestionService.uploadExcel(corpusId, file, {
                parser_name: 'mistral',
                ignore_cache: false,
                sheet_name: 'documents'
            })) {
                // Track batch start to get total document count
                if (event.step === 'batch_start') {
                    totalDocuments = event.total_documents || 0
                    processedCount = 0
                    setUploadProgress({
                        step: 'processing',
                        message: 'Téléchargement en cours...',
                        totalDocuments: totalDocuments,
                        currentDocument: 0
                    })
                }
                // Increment counter when a document reaches its terminal state.
                // Each document produces exactly one of these two events.
                else if (event.step === 'document_uploaded' || event.step === 'document_error') {
                    processedCount++
                    setUploadProgress(prev => ({
                        ...prev!,
                        step: 'processing',
                        currentDocument: processedCount
                    }))
                }
                // Show completion with final counts
                else if (event.step === 'batch_complete') {
                    const successCount = event.success_count || 0
                    const errorCount = event.error_count || 0
                    const warningCount = event.warning_count || 0
                    const totalDocuments = event.total_documents || 0
                    const ingestionId = event.ingestion_id || undefined

                    setUploadProgress({
                        step: 'batch_complete',
                        message: event.message,
                        totalDocuments: totalDocuments,
                        successCount: successCount,
                        errorCount: errorCount
                    })

                    // Store report data and open modal
                    setIngestionReportData({
                        successCount,
                        errorCount,
                        warningCount,
                        totalDocuments,
                        ingestionId
                    })
                    setShowIngestionReport(true)

                    // Refresh documents after completion
                    try {
                        setDocumentsLoading(true)
                        // Refresh corpus to get updated documents_count
                        const refreshedCorpus = await corpusService.getById(corpusId)
                        setCorpus(refreshedCorpus)
                        setTotalDocuments(refreshedCorpus.documents_count ?? 0)

                        const skip = (currentPage - 1) * pageSize
                        const result = await documentsService.getByCorpusId(corpusId, {
                            skip,
                            limit: pageSize,
                            sort_by: sortColumn ?? undefined,
                            sort_order: sortDirection ?? undefined
                        })
                        setAllDocuments(result.documents)
                        // If we're in search mode, re-run the search to refresh results
                        if (searchState) {
                            await handleSearch(undefined, searchState.currentPage)
                        } else {
                            setDocuments(result.documents)
                            setSearchTotalResults(null)
                        }
                    } catch (err) {
                        console.error('Failed to refresh documents:', err)
                        setError(err instanceof Error ? err : new Error(String(err)))
                    } finally {
                        setDocumentsLoading(false)
                    }
                    return
                }
                // Other events are handled above or can be safely ignored
            }
        } catch (error) {
            console.error('Failed to import file:', error)
            // Extract error message from ApiError or use default
            let errorMessage = 'Une erreur est survenue lors de l\'importation du fichier'
            if (error instanceof Error) {
                // ApiError stores the detail in the message field
                errorMessage = error.message
            }
            setUploadError(errorMessage)
            setUploadProgress(null)
        }
    }

    const handleExportExcel = async () => {
        if (!corpusId || !corpus) return

        setIsExporting(true)
        try {
            await documentsService.exportToExcel(corpusId, corpus.name)
            showToast('Export Excel téléchargé avec succès', 'success')
        } catch (err) {
            console.error('Failed to export documents:', err)
            const errorMessage = err instanceof Error ? err.message : String(err)
            showToast(`Erreur lors de l'export : ${errorMessage}`, 'error')
        } finally {
            setIsExporting(false)
        }
    }

    const sortedDocuments = useMemo(() => {
        // In non-search mode, backend handles sorting
        if (!searchState) {
            return documents
        }

        // In search mode, apply client-side sorting
        if (!sortColumn || !sortDirection) {
            return documents
        }

        return [...documents].sort((a, b) => {
            let aValue: string | number
            let bValue: string | number

            switch (sortColumn) {
                case 'title':
                    aValue = a.title?.toLowerCase() ?? ''
                    bValue = b.title?.toLowerCase() ?? ''
                    break
                case 'collection':
                    aValue = a.collection?.toLowerCase() ?? ''
                    bValue = b.collection?.toLowerCase() ?? ''
                    break
                case 'document_type':
                    aValue = a.document_type?.toLowerCase() ?? ''
                    bValue = b.document_type?.toLowerCase() ?? ''
                    break
                case 'author':
                    aValue = a.author?.toLowerCase() ?? ''
                    bValue = b.author?.toLowerCase() ?? ''
                    break
                case 'geo':
                    aValue = a.geo?.toLowerCase() ?? ''
                    bValue = b.geo?.toLowerCase() ?? ''
                    break
                case 'created_at':
                    aValue = new Date(a.created_at).getTime()
                    bValue = new Date(b.created_at).getTime()
                    break
                case 'publishing_date':
                    aValue = new Date(a.publishing_date ?? '').getTime()
                    bValue = new Date(b.publishing_date ?? '').getTime()
                    break
                case 'updated_at':
                    aValue = new Date(a.updated_at ?? '').getTime()
                    bValue = new Date(b.updated_at ?? '').getTime()
                    break
                case 'page_number':
                    aValue = a.page_number ?? 0
                    bValue = b.page_number ?? 0
                    break
                case 'chat_retrieval_count':
                    aValue = a.chat_retrieval_count ?? 0
                    bValue = b.chat_retrieval_count ?? 0
                    break
                default:
                    return 0
            }

            if (aValue < bValue) {
                return sortDirection === 'asc' ? -1 : 1
            }
            if (aValue > bValue) {
                return sortDirection === 'asc' ? 1 : -1
            }
            return 0
        })
    }, [documents, sortColumn, sortDirection, searchState])

    if (!corpusId) {
        return (
            <div className="fr-container">
                <Alert
                    severity="error"
                    title="Erreur"
                    description="Aucun corpus sélectionné"
                />
            </div>
        )
    }

    if (loading) {
        return (
            <div className="fr-container">
                <p>Chargement...</p>
            </div>
        )
    }

    if (error || !corpus) {
        return (
            <div className="fr-container">
                <Alert
                    severity="error"
                    title="Erreur"
                    description={error?.message || "Impossible de charger les données du corpus"}
                />
            </div>
        )
    }

    return (
        <div className="fr-container">
            {/* Toast Notification */}
            {toastMessage && (
                <div
                    style={{
                        position: 'fixed',
                        bottom: '1rem',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        zIndex: 9999,
                        maxWidth: '600px',
                        width: '90%',
                        animation: 'slideUp 0.3s ease-out',
                        backgroundColor: 'white'
                    }}
                >
                    <Alert
                        severity={toastMessage.severity}
                        title={toastMessage.severity === 'success' ? 'Succès' : 'Erreur'}
                        description={toastMessage.message}
                        onClose={() => setToastMessage(null)}
                    />
                </div>
            )}

            <deleteModal.Component
                title="Supprimer le document"
                buttons={[
                    {
                        children: 'Annuler',
                        priority: 'secondary',
                        onClick: cancelDelete
                    },
                    {
                        children: 'Supprimer',
                        priority: 'primary',
                        onClick: confirmDelete
                    }
                ]}
            >
                <p>
                    Êtes-vous sûr de vouloir supprimer le document <strong>{documentToDelete?.title}</strong> ?
                </p>
                <p className="fr-text--sm fr-text--mention-grey">
                    Cette action est irréversible.
                </p>
            </deleteModal.Component>

            <bulkDeleteModal.Component
                title="Supprimer les documents sélectionnés"
                buttons={[
                    {
                        children: 'Annuler',
                        priority: 'secondary',
                        onClick: cancelBulkDelete
                    },
                    {
                        children: 'Supprimer',
                        priority: 'primary',
                        onClick: confirmBulkDelete
                    }
                ]}
            >
                <p>
                    Êtes-vous sûr de vouloir supprimer <strong>{selectedDocuments.size} document{selectedDocuments.size > 1 ? 's' : ''}</strong> ?
                </p>
                <p className="fr-text--sm fr-text--mention-grey">
                    Cette action est irréversible et entraînera la perte de toutes les données et accès associés.
                </p>
            </bulkDeleteModal.Component>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 className="fr-h3 gradient-title" style={{ margin: 0 }}>Base documentaire</h3>
                {isCorpusManager && corpusId && !isApiSynced && (
                    <Button
                        iconId="fr-icon-file-download-line"
                        priority="secondary"
                        onClick={() => bulkImportModalRef.current?.open()}
                    >
                        Importation en masse
                    </Button>
                )}
            </div>

            {uploadError && (
                <Alert
                    closable
                    severity="error"
                    title="Erreur d'importation"
                    description={uploadError}
                    className="fr-mb-2w"
                    onClose={() => setUploadError(null)}
                />
            )}

            {deletionInProgress && (
                <Alert
                    severity="info"
                    title="Suppression en cours"
                    description="Vos documents sont en cours de suppression, merci de patienter quelques instants…"
                    className="fr-mb-2w"
                />
            )}

            {uploadProgress && uploadProgress.step === 'processing' && (
                <Alert
                    closable
                    severity="info"
                    title="L'importation a été lancée avec succès."
                    description={
                        <>
                            <p className="fr-mb-1w" style={{ marginTop: 0 }}>
                                {uploadProgress.totalDocuments === undefined ? (
                                    <>Vos documents sont actuellement en cours de traitement.</>
                                ) : uploadProgress.totalDocuments === 1 ? (
                                    <>1 document est actuellement en cours de traitement.</>
                                ) : (
                                    <>
                                        {uploadProgress.totalDocuments} documents sont actuellement en cours de
                                        traitement.
                                    </>
                                )}
                            </p>
                            {!!uploadProgress.totalDocuments && (
                                <p className="fr-text--sm fr-mb-1w">
                                    {uploadProgress.currentDocument || 0} / {uploadProgress.totalDocuments} document
                                    {uploadProgress.totalDocuments > 1 ? 's' : ''} traité
                                    {uploadProgress.totalDocuments > 1 ? 's' : ''}
                                </p>
                            )}
                            <p className="fr-mb-1w">
                                Le traitement peut prendre plusieurs minutes ou heures selon le volume (en moyenne,
                                100 documents sont ingérés par heure).
                            </p>
                            <p className="fr-mb-1w">
                                Vous pouvez continuer à utiliser SofIA, fermer votre session ou éteindre votre
                                ordinateur même si l&apos;ingestion est en cours.
                            </p>
                            <p style={{ marginBottom: 0 }}>
                                Le rapport d&apos;ingestion sera disponible à votre retour.
                            </p>
                        </>
                    }
                    className="fr-mb-2w"
                />
            )}

            {uploadProgress && uploadProgress.step === 'batch_complete' && (
                <Alert
                    closable
                    severity="success"
                    title="Importation terminée"
                    description={
                        <>
                            <span style={{ display: 'block', marginBottom: '0.5rem' }}>{uploadProgress.message}</span>
                            {uploadProgress.successCount !== undefined && uploadProgress.errorCount !== undefined && (
                                <span className="fr-text--sm" style={{ display: 'block' }}>
                                    <strong>{uploadProgress.successCount}</strong> document{uploadProgress.successCount > 1 ? 's' : ''} importé{uploadProgress.successCount > 1 ? 's' : ''} avec succès
                                    {uploadProgress.errorCount > 0 && (
                                        <>, <strong>{uploadProgress.errorCount}</strong> erreur{uploadProgress.errorCount > 1 ? 's' : ''}</>
                                    )}
                                </span>
                            )}
                        </>
                    }
                    className="fr-mb-2w"
                    onClose={() => {
                        setUploadProgress(null)
                    }}
                />
            )}

            {isCorpusManager && corpusId && !isApiSynced && (
                <BulkImportModal
                    ref={bulkImportModalRef}
                    corpusId={corpusId}
                    onImportStart={handleBulkImportStart}
                />
            )}

            {ingestionReportData && (
                <IngestionReportModal
                    isOpen={showIngestionReport}
                    onClose={() => {
                        setShowIngestionReport(false)
                        setIngestionReportData(null)
                    }}
                    successCount={ingestionReportData.successCount}
                    errorCount={ingestionReportData.errorCount}
                    warningCount={ingestionReportData.warningCount}
                    totalDocuments={ingestionReportData.totalDocuments}
                    ingestionId={ingestionReportData.ingestionId}
                />
            )}

            <nav role="navigation" className="fr-breadcrumb" aria-label="Breadcrumb">
                <ol className="fr-breadcrumb__list">
                    <li>
                        <Link className="fr-breadcrumb__link" to="/base-documentaire">Documents</Link>
                    </li>
                    <li>
                        <span className="fr-breadcrumb__link" aria-current="page">
                            {corpus.name}
                        </span>
                    </li>
                </ol>
            </nav>

            {isApiSynced && (
                <div className="fr-mb-3w">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                        <Tag small iconId="fr-icon-lock-line" nativeButtonProps={{ style: { backgroundColor: 'var(--grey-975-75)', color: 'var(--grey-425-625)' } }}>
                            Lecture seule
                        </Tag>
                    </div>
                    <Alert
                        severity="info"
                        small
                        description="Ce corpus est géré automatiquement via l'API. Les documents ne peuvent pas être modifiés manuellement dans ce module."
                        className="fr-mb-0"
                    />
                </div>
            )}
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', justifyContent: 'space-between' }}>
                <form onSubmit={handleSearch} style={{ width: '65%' }}>
                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
                        <div style={{ flex: 1 }}>
                            <Input
                                label=""
                                nativeInputProps={{
                                    type: 'search',
                                    value: searchQuery,
                                    onChange: (e) => setSearchQuery(e.target.value),
                                    placeholder: `Rechercher dans la base ${corpus.name}`
                                }}
                            />
                        </div>
                        <Button
                            type="submit"
                            iconId="fr-icon-search-line"
                            onClick={handleSearch}
                        >
                            Rechercher
                        </Button>
                        {isSearching && (
                            <Button
                                priority="secondary"
                                onClick={() => {
                                    setSearchQuery('')
                                    setIsSearching(false)
                                    setSearchState(null)
                                    setSearchTotalResults(null)
                                    setDocuments(allDocuments)
                                    // totalDocuments should remain unchanged (it's the corpus total)
                                }}
                            >
                                Réinitialiser
                            </Button>
                        )}
                    </div>
                </form>

                {totalDocuments > 0 && (
                    <Button
                        iconId="fr-icon-download-line"
                        priority="secondary"
                        onClick={handleExportExcel}
                        disabled={isExporting}
                    >
                        {isExporting ? 'Export en cours...' : 'Exporter tous les documents'}
                    </Button>
                )}
            </div>

            {documentsLoading ? (
                <p className="fr-mt-4w">Chargement des documents...</p>
            ) : documents.length === 0 ? (
                <Alert
                    severity="info"
                    title="Aucun document"
                    description="Aucun document trouvé pour ce corpus."
                    className="fr-mt-4w"
                />
            ) : (
                <>

                    <div className="fr-mt-4w" style={{ width: '100%', position: 'relative' }}>
                        <div className="fr-text--sm fr-text--mention-grey" style={{ marginBottom: '0.5rem' }}>
                            {isSearching && searchTotalResults !== null ? (
                                <>Affichage de {documents.length} résultat{documents.length > 1 ? 's' : ''} sur {searchTotalResults} document{searchTotalResults > 1 ? 's' : ''} trouvé{searchTotalResults > 1 ? 's' : ''} (sur {totalDocuments} document{totalDocuments > 1 ? 's' : ''} au total dans le corpus)</>
                            ) : (
                                <>Affichage de {documents.length} résultat{documents.length > 1 ? 's' : ''} sur {totalDocuments} document{totalDocuments > 1 ? 's' : ''} publié{totalDocuments > 1 ? 's' : ''} dans le corpus</>
                            )}
                        </div>
                        <div style={{ position: 'relative' }}>
                            {/* Left shadow gradient */}
                            {showLeftShadow && (
                                <div
                                    style={{
                                        position: 'absolute',
                                        left: 0,
                                        top: 0,
                                        bottom: 0,
                                        width: '20px',
                                        background: 'linear-gradient(to right, rgba(0, 0, 0, 0.1), transparent)',
                                        pointerEvents: 'none',
                                        zIndex: 10
                                    }}
                                />
                            )}
                            {/* Right shadow gradient */}
                            {showRightShadow && (
                                <div
                                    style={{
                                        position: 'absolute',
                                        right: 0,
                                        top: 0,
                                        bottom: 0,
                                        width: '20px',
                                        background: 'linear-gradient(to left, rgba(0, 0, 0, 0.1), transparent)',
                                        pointerEvents: 'none',
                                        zIndex: 10
                                    }}
                                />
                            )}
                            <div
                                ref={tableContainerRef}
                                className="fr-table documents-table-container"
                                style={{
                                    minWidth: '100%',
                                    overflowX: 'auto',
                                    overflowY: 'visible',
                                    scrollbarWidth: 'none', // Firefox
                                    msOverflowStyle: 'none' // IE and Edge
                                }}
                            >
                                <table className="fr-table__content" style={{ width: '100%', minWidth: '800px', position: 'relative' }}>
                                    <thead>
                                        <tr>
                                            {isCorpusManager && !isApiSynced && (
                                                <th style={{ verticalAlign: 'middle', width: '40px', textAlign: 'center' }}>
                                                    <input
                                                        type="checkbox"
                                                        checked={sortedDocuments.length > 0 && selectedDocuments.size === sortedDocuments.length}
                                                        onChange={toggleSelectAll}
                                                        aria-label="Sélectionner tous les documents"
                                                        style={{ cursor: 'pointer', width: '16px', height: '16px' }}
                                                    />
                                                </th>
                                            )}
                                            {[
                                                { key: 'title' as SortColumn, label: 'Nom du document' },
                                                { key: 'collection' as SortColumn, label: 'Collection' },
                                                { key: 'document_type' as SortColumn, label: 'Type' },
                                                { key: 'author' as SortColumn, label: 'Auteur(s)' },
                                                { key: 'geo' as SortColumn, label: 'Géographie' },
                                                { key: 'created_at' as SortColumn, label: 'Ajouté le' },
                                                { key: 'publishing_date' as SortColumn, label: 'Publié (année)' },
                                                { key: 'updated_at' as SortColumn, label: 'Modifié' },
                                                { key: 'page_number' as SortColumn, label: 'Pages' },
                                                { key: 'chat_retrieval_count' as SortColumn, label: 'Utilisation du document dans le chat' }
                                            ].map(({ key, label }) => (
                                                <th key={key} className="fr-cell--sort" style={{ verticalAlign: 'middle' }}>
                                                    <span>{label}</span>
                                                    <button
                                                        className="fr-btn fr-btn--sort"
                                                        onClick={() => handleSort(key)}
                                                        aria-label={`Trier par ${label}`}
                                                        style={{
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'space-between',
                                                            width: '100%',
                                                            gap: '0.5rem',
                                                            whiteSpace: 'nowrap'
                                                        }}
                                                    >
                                                        {sortColumn === key && sortDirection && (
                                                            <span className={`fr-icon fr-icon-${sortDirection === 'asc' ? 'sort-asc' : 'sort-desc'}`} aria-hidden="true" />
                                                        )}
                                                        {sortColumn !== key && (
                                                            <span className="fr-icon fr-icon-sort-asc" aria-hidden="true" style={{ opacity: 0.3 }} />
                                                        )}
                                                    </button>
                                                </th>
                                            ))}
                                            <th style={{ verticalAlign: 'middle', width: '100px' }}>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {sortedDocuments.map((doc) => (
                                            <tr key={doc.document_id} style={selectedDocuments.has(doc.document_id) ? { backgroundColor: 'var(--background-alt-blue-france)' } : undefined}>
                                                {isCorpusManager && !isApiSynced && (
                                                    <td style={{ width: '40px', textAlign: 'center', verticalAlign: 'middle' }}>
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedDocuments.has(doc.document_id)}
                                                            onChange={() => toggleDocumentSelection(doc.document_id)}
                                                            aria-label={`Sélectionner ${doc.title}`}
                                                            style={{ cursor: 'pointer', width: '16px', height: '16px' }}
                                                        />
                                                    </td>
                                                )}
                                                <td style={{ width: '300px' }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                        {isNewDocument(doc.created_at) && (
                                                            <Badge severity="info" small>
                                                                Nouveau
                                                            </Badge>
                                                        )}
                                                        <Tooltip kind="hover" title={doc.title || ''}>
                                                            <span
                                                                style={{
                                                                    maxWidth: '200px',
                                                                    overflow: 'hidden',
                                                                    textOverflow: 'ellipsis',
                                                                    whiteSpace: 'nowrap',
                                                                    display: 'block',
                                                                    minWidth: 0,
                                                                    left: 0
                                                                }}
                                                            >
                                                                {doc.title}
                                                            </span>
                                                        </Tooltip>
                                                    </div>
                                                </td>
                                                <td style={{ maxWidth: '150px' }}>
                                                    <span
                                                        style={{
                                                            overflow: 'hidden',
                                                            textOverflow: 'ellipsis',
                                                            whiteSpace: 'nowrap',
                                                            display: 'block'
                                                        }}
                                                    >
                                                        {doc.collection}
                                                    </span>
                                                </td>
                                                <td style={{ maxWidth: '100px' }}>
                                                    <span
                                                        style={{
                                                            overflow: 'hidden',
                                                            textOverflow: 'ellipsis',
                                                            whiteSpace: 'nowrap',
                                                            display: 'block'
                                                        }}
                                                    >
                                                        {doc.document_type}
                                                    </span>
                                                </td>
                                                <td style={{ maxWidth: '150px' }}>
                                                    <Tooltip kind="hover" title={doc.author || ''}>
                                                        <span
                                                            style={{
                                                                overflow: 'hidden',
                                                                textOverflow: 'ellipsis',
                                                                whiteSpace: 'nowrap',
                                                                display: 'block'
                                                            }}
                                                        >
                                                            {doc.author}
                                                        </span>
                                                    </Tooltip>
                                                </td>
                                                <td style={{ maxWidth: '120px' }}>
                                                    <span
                                                        style={{
                                                            overflow: 'hidden',
                                                            textOverflow: 'ellipsis',
                                                            whiteSpace: 'nowrap',
                                                            display: 'block'
                                                        }}
                                                    >
                                                        {doc.geo}
                                                    </span>
                                                </td>
                                                <td style={{ maxWidth: '100px' }}>{formatDateOnly(doc.created_at)}</td>
                                                <td style={{ maxWidth: '100px' }}>{getYear(doc.publishing_date)}</td>
                                                <td style={{ maxWidth: '100px' }}>{formatDateOnly(doc.updated_at)}</td>
                                                <td style={{ maxWidth: '80px' }}>{doc.page_number?.toString()}</td>
                                                <td style={{ maxWidth: '100px', textAlign: 'center' }}>{doc.chat_retrieval_count ?? 0}</td>
                                                <td style={{ maxWidth: '100px', position: 'relative', overflow: 'visible' }}>
                                                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', justifyContent: 'center' }}>
                                                        {doc.url && (
                                                            <Tooltip kind="hover" title="Ouvrir le document">
                                                                <Button
                                                                    iconId="fr-icon-eye-line"
                                                                    priority="tertiary no outline"
                                                                    title="Ouvrir le document"
                                                                    nativeButtonProps={{
                                                                        style: {
                                                                            height: '16px'
                                                                        },
                                                                        onClick: (e) => {
                                                                            e.preventDefault()
                                                                            e.stopPropagation()
                                                                            window.open(doc.url, '_blank', 'noopener,noreferrer')
                                                                        }
                                                                    }}
                                                                />
                                                            </Tooltip>
                                                        )}
                                                        {isCorpusManager && !isApiSynced && (
                                                            <div
                                                                style={{
                                                                    position: 'relative',
                                                                    flexShrink: 0
                                                                }}
                                                                data-menu-container
                                                            >
                                                                <Button
                                                                    iconId="fr-icon-more-line"
                                                                    priority="tertiary no outline"
                                                                    title="Options"
                                                                    nativeButtonProps={{
                                                                        id: `menu-button-${doc.document_id}`,
                                                                        style: {
                                                                            transform: 'rotate(90deg)',
                                                                            color: 'var(--text-default-grey)',
                                                                            height: '16px'
                                                                        }
                                                                    }}
                                                                    onClick={(e) => {
                                                                        e.preventDefault()
                                                                        e.stopPropagation()
                                                                        setOpenMenuId(openMenuId === doc.document_id ? null : doc.document_id)
                                                                    }}
                                                                />
                                                                {openMenuId === doc.document_id && (
                                                                    <MenuDropdown
                                                                        buttonId={`menu-button-${doc.document_id}`}
                                                                        onDelete={() => handleDeleteClick(doc)}
                                                                        onRefresh={() => handleRefreshClick(doc)}
                                                                    />
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        {/* Sticky bottom bar for bulk actions */}
                        {selectedDocuments.size > 0 && (
                            <div
                                style={{
                                    position: 'fixed',
                                    bottom: '1.5rem',
                                    left: '50%',
                                    transform: 'translateX(-50%)',
                                    maxWidth: '500px',
                                    width: '90%',
                                    backgroundColor: 'var(--background-default-grey)',
                                    border: '1px solid var(--border-default-blue-france)',
                                    borderRadius: '8px',
                                    padding: '0.75rem 1.5rem',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    zIndex: 9998,
                                    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)'
                                }}
                            >
                                <span className="fr-text--bold" style={{ fontSize: '0.95rem' }}>
                                    {selectedDocuments.size} document{selectedDocuments.size > 1 ? 's' : ''} sélectionné{selectedDocuments.size > 1 ? 's' : ''}
                                </span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                    <Button
                                        iconId="fr-icon-refresh-line"
                                        priority="secondary"
                                        size="small"
                                        onClick={handleBulkRefresh}
                                    >
                                        Rafraîchir
                                    </Button>
                                    <Button
                                        iconId="fr-icon-delete-line"
                                        priority="primary"
                                        size="small"
                                        onClick={handleBulkDeleteClick}
                                        nativeButtonProps={{
                                            style: {
                                                backgroundColor: 'var(--background-flat-error)',
                                            }
                                        }}
                                    >
                                        Supprimer
                                    </Button>
                                    <Button
                                        iconId="fr-icon-close-line"
                                        priority="tertiary no outline"
                                        size="small"
                                        title="Tout désélectionner"
                                        onClick={() => setSelectedDocuments(new Set())}
                                    />
                                </div>
                            </div>
                        )}
                        {/* Fixed scrollbar at bottom of viewport */}
                        <div
                            ref={fixedScrollbarRef}
                            style={{
                                position: 'fixed',
                                bottom: selectedDocuments.size > 0 ? '80px' : 0,
                                left: 0,
                                height: '17px', // Standard scrollbar height
                                overflowX: 'auto',
                                overflowY: 'hidden',
                                zIndex: 1000,
                                pointerEvents: 'auto'
                            }}
                        >
                            <div style={{
                                width: '100%',
                                height: '1px'
                            }} />
                        </div>
                        {/* Pagination Controls */}
                        {(() => {
                            const activePage = isSearching && searchState ? searchState.currentPage : currentPage
                            const totalForPagination = isSearching && searchTotalResults !== null ? searchTotalResults : totalDocuments

                            const onPageChange = (newPage: number) => {
                                if (isSearching && searchState) {
                                    handleSearchPageChange(newPage)
                                } else {
                                    setCurrentPage(newPage)
                                }
                            }

                            return (
                                <div style={{ marginTop: '1rem', paddingTop: '0.5rem' }}>
                                    <Pagination
                                        currentPage={activePage}
                                        totalItems={totalForPagination}
                                        pageSize={pageSize}
                                        onPageChange={onPageChange}
                                    />
                                </div>
                            )
                        })()}
                    </div>
                </>
            )}
        </div>
    )
}
