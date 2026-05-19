import { useState, useEffect, useMemo } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { Alert } from '@codegouvfr/react-dsfr/Alert'
import { Tabs } from '@codegouvfr/react-dsfr/Tabs'
import { Badge } from '@codegouvfr/react-dsfr/Badge'
import { Tooltip } from '@codegouvfr/react-dsfr/Tooltip'
import type { IngestionReport, DocumentSummary } from '@/interfaces/corpus'
import corpusService from '@/services/corpus-service'
import documentsService from '@/services/documents-service'
import ingestionService from '@/services/ingestion-service'
import { Button } from '@codegouvfr/react-dsfr/Button'
import { createModal } from '@codegouvfr/react-dsfr/Modal'
import { formatDate } from '@/lib/date-utils'

type TabStatus = 'success' | 'warning' | 'error'
type SortColumn = 'title' | 'publishing_date' | 'page_number' | 'status_title' | 'comment'
type SortDirection = 'asc' | 'desc' | null

export function IngestionDetail() {
    const { ingestionId } = useParams<{ ingestionId: string }>()
    const { currentUser } = useAuth()
    const [report, setReport] = useState<IngestionReport | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<Error | null>(null)
    const [activeTab, setActiveTab] = useState<TabStatus>('success')
    const [documentToDelete, setDocumentToDelete] = useState<DocumentSummary | null>(null)
    const [documentToRestore, setDocumentToRestore] = useState<DocumentSummary | null>(null)
    const [documentToHardDelete, setDocumentToHardDelete] = useState<DocumentSummary | null>(null)
    const [deleting, setDeleting] = useState(false)
    const [restoring, setRestoring] = useState(false)
    const [hardDeleting, setHardDeleting] = useState(false)
    const [sortColumn, setSortColumn] = useState<SortColumn | null>(null)
    const [sortDirection, setSortDirection] = useState<SortDirection>(null)
    const [toastMessage, setToastMessage] = useState<{ message: string; severity: 'success' | 'error' } | null>(null)

    const deleteModal = useMemo(() => createModal({
        isOpenedByDefault: false,
        id: 'delete-document-modal'
    }), [])

    const restoreModal = useMemo(() => createModal({
        isOpenedByDefault: false,
        id: 'restore-document-modal'
    }), [])

    const hardDeleteModal = useMemo(() => createModal({
        isOpenedByDefault: false,
        id: 'hard-delete-document-modal'
    }), [])

    const showToast = (message: string, severity: 'success' | 'error' = 'success') => {
        setToastMessage({ message, severity })
        setTimeout(() => {
            setToastMessage(null)
        }, 5000)
    }

    useEffect(() => {
        const fetchReport = async () => {
            if (!ingestionId || !currentUser) return

            setLoading(true)
            setError(null)
            try {
                // Fetch the report directly using the ingestion service
                const fetchedReport = await ingestionService.getReport(ingestionId)

                // Get corpus name if not already in the report
                if (!fetchedReport.corpus_name) {
                    try {
                        const corpus = await corpusService.getById(fetchedReport.corpus_id)
                        fetchedReport.corpus_name = corpus.name
                    } catch (err) {
                        console.error('Failed to fetch corpus name:', err)
                        // Continue without corpus name
                    }
                }

                setReport(fetchedReport)

                // Set default tab based on available documents
                if (fetchedReport.documents) {
                    if (fetchedReport.documents.some((d: { status: string; documents: unknown[] }) => d.status === 'success' && d.documents.length > 0)) {
                        setActiveTab('success')
                    } else if (fetchedReport.documents.some((d: { status: string; documents: unknown[] }) => d.status === 'warning' && d.documents.length > 0)) {
                        setActiveTab('warning')
                    } else if (fetchedReport.documents.some((d: { status: string; documents: unknown[] }) => d.status === 'error' && d.documents.length > 0)) {
                        setActiveTab('error')
                    }
                }
            } catch (err) {
                console.error('Failed to fetch ingestion report:', err)
                setError(err instanceof Error ? err : new Error(String(err)))
            } finally {
                setLoading(false)
            }
        }

        fetchReport()
    }, [ingestionId, currentUser])

    const handleDeleteClick = (doc: DocumentSummary) => {
        setDocumentToDelete(doc)
        deleteModal.open()
    }

    const handleDeleteConfirm = async () => {
        if (!documentToDelete?.document_id) return

        setDeleting(true)
        try {
            await documentsService.delete(documentToDelete.document_id)

            // Mark the document as inactive instead of removing it
            if (report) {
                const updatedReport = { ...report }
                updatedReport.documents = report.documents.map(statusDoc => ({
                    ...statusDoc,
                    documents: statusDoc.documents.map(d =>
                        d.document_id === documentToDelete.document_id
                            ? { ...d, is_active: false }
                            : d
                    )
                }))
                setReport(updatedReport)
            }

            setDocumentToDelete(null)
            deleteModal.close()
        } catch (err) {
            console.error('Failed to delete document:', err)
            const errorMessage = err instanceof Error ? err.message : 'Erreur lors de la suppression'
            alert(`Erreur: ${errorMessage}`)
        } finally {
            setDeleting(false)
        }
    }

    const handleDeleteCancel = () => {
        setDocumentToDelete(null)
        deleteModal.close()
    }

    // --- Restore handlers ---
    const handleRestoreClick = (doc: DocumentSummary) => {
        setDocumentToRestore(doc)
        restoreModal.open()
    }

    const handleRestoreConfirm = async () => {
        if (!documentToRestore?.document_id) return

        setRestoring(true)
        try {
            await documentsService.restore(documentToRestore.document_id)

            // Mark the document as active again
            if (report) {
                const updatedReport = { ...report }
                updatedReport.documents = report.documents.map(statusDoc => ({
                    ...statusDoc,
                    documents: statusDoc.documents.map(d =>
                        d.document_id === documentToRestore.document_id
                            ? { ...d, is_active: true }
                            : d
                    )
                }))
                setReport(updatedReport)
            }

            setDocumentToRestore(null)
            restoreModal.close()
            showToast('Document récupéré', 'success')
        } catch (err) {
            console.error('Failed to restore document:', err)
            const errorMessage = err instanceof Error ? err.message : 'Erreur lors de la récupération'
            showToast(`Erreur: ${errorMessage}`, 'error')
        } finally {
            setRestoring(false)
        }
    }

    const handleRestoreCancel = () => {
        setDocumentToRestore(null)
        restoreModal.close()
    }

    // --- Hard delete handlers ---
    const handleHardDeleteClick = (doc: DocumentSummary) => {
        setDocumentToHardDelete(doc)
        hardDeleteModal.open()
    }

    const handleHardDeleteConfirm = async () => {
        if (!documentToHardDelete?.document_id) return

        setHardDeleting(true)
        try {
            await documentsService.delete(documentToHardDelete.document_id, 'hard')

            // Remove the document completely from the report
            if (report) {
                const updatedReport = { ...report }
                updatedReport.documents = report.documents.map(statusDoc => ({
                    ...statusDoc,
                    documents: statusDoc.documents.filter(d =>
                        d.document_id !== documentToHardDelete.document_id
                    )
                }))
                setReport(updatedReport)
            }

            setDocumentToHardDelete(null)
            hardDeleteModal.close()
            showToast('Document supprimé définitivement', 'success')
        } catch (err) {
            console.error('Failed to hard delete document:', err)
            const errorMessage = err instanceof Error ? err.message : 'Erreur lors de la suppression définitive'
            showToast(`Erreur: ${errorMessage}`, 'error')
        } finally {
            setHardDeleting(false)
        }
    }

    const handleHardDeleteCancel = () => {
        setDocumentToHardDelete(null)
        hardDeleteModal.close()
    }

    // Get documents by status
    const documentsByStatus = useMemo(() => {
        if (!report?.documents) return { success: [], warning: [], error: [] }

        const success: DocumentSummary[] = []
        const warning: DocumentSummary[] = []
        const error: DocumentSummary[] = []

        report.documents.forEach(statusDoc => {
            if (statusDoc.status === 'success') {
                success.push(...statusDoc.documents)
            } else if (statusDoc.status === 'warning') {
                warning.push(...statusDoc.documents)
            } else if (statusDoc.status === 'error') {
                error.push(...statusDoc.documents)
            }
        })

        return { success, warning, error }
    }, [report])

    // Tab configuration
    const tabs = useMemo(() => {
        return [
            {
                tabId: 'success',
                label: ` 🟢 Ajouté avec succès (${documentsByStatus.success.length})`
            },
            {
                tabId: 'warning',
                label: `🟡 A vérifier (${documentsByStatus.warning.length})`
            },
            {
                tabId: 'error',
                label: `🔴 Rapport d’erreur (${documentsByStatus.error.length})`
            }
        ]
    }, [documentsByStatus])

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

    const sortedDocuments = useMemo(() => {
        const docs = documentsByStatus[activeTab] || []

        if (!sortColumn || !sortDirection) {
            return docs
        }

        return [...docs].sort((a, b) => {
            let aValue: string | number
            let bValue: string | number

            switch (sortColumn) {
                case 'title':
                    aValue = (a.title || '').toLowerCase()
                    bValue = (b.title || '').toLowerCase()
                    break
                case 'publishing_date':
                    // Extract year from publishing_date (format: YYYY-MM-DD or YYYY)
                    const aYear = a.publishing_date ? parseInt(a.publishing_date.substring(0, 4)) || 0 : 0
                    const bYear = b.publishing_date ? parseInt(b.publishing_date.substring(0, 4)) || 0 : 0
                    aValue = aYear
                    bValue = bYear
                    break
                case 'page_number':
                    aValue = a.page_number ?? 0
                    bValue = b.page_number ?? 0
                    break
                case 'status_title':
                    aValue = (a.status_title || '').toLowerCase()
                    bValue = (b.status_title || '').toLowerCase()
                    break
                case 'comment':
                    aValue = (a.comment || '').toLowerCase()
                    bValue = (b.comment || '').toLowerCase()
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
    }, [documentsByStatus, activeTab, sortColumn, sortDirection])

    const currentDocuments = sortedDocuments

    if (!ingestionId) {
        return (
            <div className="fr-container">
                <Alert
                    severity="error"
                    title="Erreur"
                    description="Aucun rapport d'ingestion sélectionné"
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

    if (error || !report) {
        return (
            <div className="fr-container">
                <Alert
                    severity="error"
                    title="Erreur"
                    description={error?.message || "Impossible de charger le rapport d'ingestion"}
                />
            </div>
        )
    }

    return (
        <div className="fr-container">
            <deleteModal.Component
                title="Supprimer le document"
                buttons={[
                    {
                        children: 'Annuler',
                        priority: 'secondary',
                        onClick: handleDeleteCancel,
                        disabled: deleting
                    },
                    {
                        children: deleting ? 'Suppression...' : 'Supprimer',
                        priority: 'primary',
                        onClick: handleDeleteConfirm,
                        disabled: deleting
                    }
                ]}
            >
                <p>
                    Êtes-vous sûr de vouloir supprimer le document <strong>{documentToDelete?.title || 'sélectionné'}</strong> ?
                </p>
                <p className="fr-text--sm fr-text--mention-grey">
                    Cette action est irréversible.
                </p>
            </deleteModal.Component>

            <restoreModal.Component
                title="Récupérer le document"
                buttons={[
                    {
                        children: 'Annuler',
                        priority: 'secondary',
                        onClick: handleRestoreCancel,
                        disabled: restoring
                    },
                    {
                        children: restoring ? 'Récupération...' : 'Confirmer',
                        priority: 'primary',
                        onClick: handleRestoreConfirm,
                        disabled: restoring
                    }
                ]}
            >
                <p>
                    Êtes-vous sûr de vouloir réintégrer ce document à la base documentaire ?
                </p>
            </restoreModal.Component>

            <hardDeleteModal.Component
                title="Supprimer définitivement le document"
                buttons={[
                    {
                        children: 'Annuler',
                        priority: 'secondary',
                        onClick: handleHardDeleteCancel,
                        disabled: hardDeleting
                    },
                    {
                        children: hardDeleting ? 'Suppression...' : 'Confirmer',
                        priority: 'primary',
                        onClick: handleHardDeleteConfirm,
                        disabled: hardDeleting
                    }
                ]}
            >
                <p>
                    Êtes-vous sûr de vouloir supprimer définitivement le document <strong>{documentToHardDelete?.title || 'sélectionné'}</strong> de la base documentaire ? Toutes les informations associées seront supprimées.
                </p>
                <p className="fr-text--sm fr-text--mention-grey">
                    Cette action est irréversible.
                </p>
            </hardDeleteModal.Component>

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

            <div className="">
                <h2 className="fr-h3 gradient-title fr-mb-2w">Rapport d'ingestion documentaire</h2>

                <nav role="navigation" className="fr-breadcrumb" aria-label="Breadcrumb">
                    <ol className="fr-breadcrumb__list">
                        <li>
                            <Link className="fr-breadcrumb__link" to="/ingestions">Historique</Link>
                        </li>
                        <li>
                            <span className="fr-breadcrumb__link" aria-current="page">
                                {formatDate(report.ingestion_date)}
                            </span>
                        </li>
                    </ol>
                </nav>

                <div className="tabs-no-border">
                    <style>{`
                    `}</style>
                    <Tabs
                        tabs={tabs}
                        selectedTabId={activeTab}
                        onTabChange={(tabId) => {
                            setActiveTab(tabId as TabStatus)
                            // Reset sort when switching tabs
                            setSortColumn(null)
                            setSortDirection(null)
                        }}
                    >
                        {currentDocuments.length === 0 ? (
                            <Alert
                                severity="info"
                                title="Aucun document"
                                description={`Aucun document avec le statut "${activeTab === 'success' ? 'succès' : activeTab === 'warning' ? 'à vérifier' : 'erreur'}" dans ce rapport.`}
                                className="fr-mt-4w"
                            />
                        ) : (
                            <div className="" style={{ overflowX: 'auto', width: '100%' }}>
                                <div className="fr-table" style={{ minWidth: '100%' }}>
                                    <table className="fr-table__content" style={{ width: '100%', minWidth: '800px', boxShadow: 'none' }}>
                                        <thead>
                                            <tr>
                                                <th className="fr-cell--sort" style={{ verticalAlign: 'middle' }}>
                                                    <span>Nom du document</span>
                                                    <button
                                                        className="fr-btn fr-btn--sort"
                                                        onClick={() => handleSort('title')}
                                                        aria-label="Trier par nom du document"
                                                        style={{
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'space-between',
                                                            width: '100%',
                                                            gap: '0.5rem',
                                                            whiteSpace: 'nowrap'
                                                        }}
                                                    >
                                                        {sortColumn === 'title' && sortDirection && (
                                                            <span className={`fr-icon fr-icon-${sortDirection === 'asc' ? 'sort-asc' : 'sort-desc'}`} aria-hidden="true" />
                                                        )}
                                                        {sortColumn !== 'title' && (
                                                            <span className="fr-icon fr-icon-sort-asc" aria-hidden="true" style={{ opacity: 0.3 }} />
                                                        )}
                                                    </button>
                                                </th>
                                                {activeTab == 'success' && (
                                                    <th className="fr-cell--sort" style={{ verticalAlign: 'middle' }}>
                                                        <span>Année de publication</span>
                                                        <button
                                                            className="fr-btn fr-btn--sort"
                                                            onClick={() => handleSort('publishing_date')}
                                                            aria-label="Trier par année de publication"
                                                            style={{
                                                                display: 'inline-flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'space-between',
                                                                width: '100%',
                                                                gap: '0.5rem',
                                                                whiteSpace: 'nowrap'
                                                            }}
                                                        >
                                                            {sortColumn === 'publishing_date' && sortDirection && (
                                                                <span className={`fr-icon fr-icon-${sortDirection === 'asc' ? 'sort-asc' : 'sort-desc'}`} aria-hidden="true" />
                                                            )}
                                                            {sortColumn !== 'publishing_date' && (
                                                                <span className="fr-icon fr-icon-sort-asc" aria-hidden="true" style={{ opacity: 0.3 }} />
                                                            )}
                                                        </button>
                                                    </th>
                                                )}
                                                {activeTab == 'success' && (
                                                    <th className="fr-cell--sort" style={{ verticalAlign: 'middle' }}>
                                                        <span>Pages</span>
                                                        <button
                                                            className="fr-btn fr-btn--sort"
                                                            onClick={() => handleSort('page_number')}
                                                            aria-label="Trier par pages"
                                                            style={{
                                                                display: 'inline-flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'space-between',
                                                                width: '100%',
                                                                gap: '0.5rem',
                                                                whiteSpace: 'nowrap'
                                                            }}
                                                        >
                                                            {sortColumn === 'page_number' && sortDirection && (
                                                                <span className={`fr-icon fr-icon-${sortDirection === 'asc' ? 'sort-asc' : 'sort-desc'}`} aria-hidden="true" />
                                                            )}
                                                            {sortColumn !== 'page_number' && (
                                                                <span className="fr-icon fr-icon-sort-asc" aria-hidden="true" style={{ opacity: 0.3 }} />
                                                            )}
                                                        </button>
                                                    </th>
                                                )}
                                                {activeTab !== 'success' && (
                                                    <th className="fr-cell--sort" style={{ verticalAlign: 'middle' }}>
                                                        <span>Statut</span>
                                                        <button
                                                            className="fr-btn fr-btn--sort"
                                                            onClick={() => handleSort('status_title')}
                                                            aria-label="Trier par statut"
                                                            style={{
                                                                display: 'inline-flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'space-between',
                                                                width: '100%',
                                                                gap: '0.5rem',
                                                                whiteSpace: 'nowrap'
                                                            }}
                                                        >
                                                            {sortColumn === 'status_title' && sortDirection && (
                                                                <span className={`fr-icon fr-icon-${sortDirection === 'asc' ? 'sort-asc' : 'sort-desc'}`} aria-hidden="true" />
                                                            )}
                                                            {sortColumn !== 'status_title' && (
                                                                <span className="fr-icon fr-icon-sort-asc" aria-hidden="true" style={{ opacity: 0.3 }} />
                                                            )}
                                                        </button>
                                                    </th>
                                                )}
                                                {activeTab !== 'success' && (
                                                    <th className="fr-cell--sort" style={{ verticalAlign: 'middle' }}>
                                                        <span>Commentaires</span>
                                                        <button
                                                            className="fr-btn fr-btn--sort"
                                                            onClick={() => handleSort('comment')}
                                                            aria-label="Trier par commentaires"
                                                            style={{
                                                                display: 'inline-flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'space-between',
                                                                width: '100%',
                                                                gap: '0.5rem',
                                                                whiteSpace: 'nowrap'
                                                            }}
                                                        >
                                                            {sortColumn === 'comment' && sortDirection && (
                                                                <span className={`fr-icon fr-icon-${sortDirection === 'asc' ? 'sort-asc' : 'sort-desc'}`} aria-hidden="true" />
                                                            )}
                                                            {sortColumn !== 'comment' && (
                                                                <span className="fr-icon fr-icon-sort-asc" aria-hidden="true" style={{ opacity: 0.3 }} />
                                                            )}
                                                        </button>
                                                    </th>
                                                )}
                                                {activeTab == 'warning' && <th>Actions</th>}
                                                {activeTab == 'success' && <th></th>}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {currentDocuments.map((doc, index) => {
                                                // Grey out inactive documents, except in error tab
                                                const isInactive = doc.is_active === false && activeTab !== 'error'
                                                return (
                                                    <tr
                                                        key={doc.document_id || index}
                                                        className={isInactive ? 'inactive-row' : undefined}
                                                    >
                                                        <td style={{ maxWidth: '250px' }}>
                                                            <Tooltip kind="hover" title={doc.title || ''}>
                                                                <span
                                                                    style={{
                                                                        overflow: 'hidden',
                                                                        textOverflow: 'ellipsis',
                                                                        whiteSpace: 'nowrap',
                                                                        display: 'block',
                                                                        color: isInactive ? 'var(--text-mention-grey)' : undefined
                                                                    }}
                                                                >
                                                                    {doc.title || 'Sans titre'}
                                                                </span>
                                                            </Tooltip>
                                                        </td>
                                                        {activeTab == 'success' && (
                                                            <td style={{
                                                                color: isInactive ? 'var(--text-mention-grey)' : undefined
                                                            }}>
                                                                {doc.publishing_date
                                                                    ? doc.publishing_date.substring(0, 4)
                                                                    : '-'}
                                                            </td>
                                                        )}
                                                        {activeTab == 'success' && <td style={{
                                                            color: isInactive ? 'var(--text-mention-grey)' : undefined
                                                        }}>
                                                            {doc.page_number ? doc.page_number.toString() : '-'}
                                                        </td>}
                                                        {activeTab !== 'success' && (
                                                            <>
                                                                <td style={{ maxWidth: '120px' }}>
                                                                    {doc.status_title && (
                                                                        <Tooltip kind="hover" title={doc.status_title || ''}>
                                                                            <Badge
                                                                                severity={activeTab === 'error' ? 'error' : 'warning'}
                                                                                small
                                                                                style={{
                                                                                    overflow: 'hidden',
                                                                                    textOverflow: 'ellipsis',
                                                                                    whiteSpace: 'nowrap',
                                                                                    display: 'block',
                                                                                    opacity: isInactive ? 0.5 : 1
                                                                                }}
                                                                            >
                                                                                {doc.status_title}
                                                                            </Badge>
                                                                        </Tooltip>
                                                                    )}
                                                                </td>
                                                                <td style={{ maxWidth: '250px' }}>
                                                                    <Tooltip kind="hover" title={doc.comment || ''}>
                                                                        <span
                                                                            style={{
                                                                                overflow: 'hidden',
                                                                                textOverflow: 'ellipsis',
                                                                                whiteSpace: 'nowrap',
                                                                                display: 'block',
                                                                                color: isInactive ? 'var(--text-mention-grey)' : undefined
                                                                            }}
                                                                        >
                                                                            {doc.comment || '-'}
                                                                        </span>
                                                                    </Tooltip>
                                                                </td>
                                                            </>
                                                        )}
                                                        {activeTab == 'warning' && <td>
                                                            {isInactive ? (
                                                                <div style={{ display: 'flex', gap: '0.25rem' }}>
                                                                    <Button
                                                                        iconId="fr-icon-refresh-line"
                                                                        priority="tertiary no outline"
                                                                        size="small"
                                                                        title="Récupérer le document"
                                                                        onClick={() => handleRestoreClick(doc)}
                                                                    />
                                                                    <Button
                                                                        iconId="fr-icon-delete-fill"
                                                                        priority="tertiary no outline"
                                                                        size="small"
                                                                        title="Supprimer totalement"
                                                                        onClick={() => handleHardDeleteClick(doc)}
                                                                    />
                                                                </div>
                                                            ) : (
                                                                <Button
                                                                    iconId="fr-icon-delete-line"
                                                                    priority="tertiary no outline"
                                                                    size="small"
                                                                    title="Supprimer le document"
                                                                    onClick={() => handleDeleteClick(doc)}
                                                                />
                                                            )}
                                                        </td>}
                                                        {activeTab == 'success' && <td>
                                                            {isInactive ? (
                                                                <div style={{ display: 'flex', gap: '0.25rem' }}>
                                                                    <Button
                                                                        iconId="fr-icon-refresh-line"
                                                                        priority="tertiary no outline"
                                                                        size="small"
                                                                        title="Récupérer le document"
                                                                        onClick={() => handleRestoreClick(doc)}
                                                                    />
                                                                    <Button
                                                                        iconId="fr-icon-delete-fill"
                                                                        priority="tertiary no outline"
                                                                        size="small"
                                                                        title="Supprimer totalement"
                                                                        onClick={() => handleHardDeleteClick(doc)}
                                                                    />
                                                                </div>
                                                            ) : doc.url ? (
                                                                <Button
                                                                    linkProps={{
                                                                        href: doc.url,
                                                                        target: '_blank',
                                                                        rel: 'noopener noreferrer'
                                                                    }}
                                                                    iconId="fr-icon-eye-line"
                                                                    priority="tertiary no outline"
                                                                    size="small"
                                                                    title="Ouvrir le document"
                                                                />
                                                            ) : (
                                                                <span className="fr-text--sm fr-text--mention-grey">-</span>
                                                            )}
                                                        </td>}
                                                    </tr>
                                                )
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </Tabs>
                </div>
            </div>
        </div>
    )
}


