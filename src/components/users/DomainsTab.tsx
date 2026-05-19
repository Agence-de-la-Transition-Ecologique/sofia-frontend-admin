import { useState, useEffect, useMemo, useCallback } from 'react'
import { Alert } from '@codegouvfr/react-dsfr/Alert'
import { Input } from '@codegouvfr/react-dsfr/Input'
import { createModal } from '@codegouvfr/react-dsfr/Modal'
import { useAuth } from '@/contexts/AuthContext'
import domainsService from '@/services/domains-service'
import type { Domain } from '@/interfaces/domain'
import { DeleteDomainModal } from './DeleteDomainModal'
import { DomainsTable } from './DomainsTable'
import { Pagination } from '@/components/Pagination'

type SortColumn = 'domain_name' | 'created_at' | 'active_users_count' | 'environmental_impact' | 'last_activity'
type SortDirection = 'asc' | 'desc' | null

// Map UI column names to backend field names
const DOMAIN_SORT_FIELD_MAP: Record<SortColumn, string> = {
    'domain_name': 'domain_name',
    'created_at': 'created_at',
    'active_users_count': 'active_users_count',
    'environmental_impact': 'total_gwp',
    'last_activity': 'last_activity'
}

interface DomainsTabProps {
    orgId: string | undefined
    refreshTrigger?: number
}

export function DomainsTab({ orgId, refreshTrigger }: DomainsTabProps) {
    const { currentUser } = useAuth()
    const [domains, setDomains] = useState<Domain[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<Error | null>(null)
    const [domainToDelete, setDomainToDelete] = useState<Domain | null>(null)
    const [toastMessage, setToastMessage] = useState<{ message: string; severity: 'success' | 'error' } | null>(null)
    const [sortColumn, setSortColumn] = useState<SortColumn | null>(null)
    const [sortDirection, setSortDirection] = useState<SortDirection>(null)
    const [searchTerm, setSearchTerm] = useState('')
    const [currentPage, setCurrentPage] = useState(1)
    const [totalDomains, setTotalDomains] = useState(0)
    const pageSize = 25

    // Check if user is PRODUCT_OWNER (has full access) or CORPUS_MANAGER (read-only)
    const hasProductOwnerRole = useMemo(() => {
        return currentUser?.roles?.some(role => role.role_name === 'PRODUCT_OWNER') ?? false
    }, [currentUser])

    const isReadOnlyMode = !hasProductOwnerRole

    const deleteModal = useMemo(() => createModal({
        isOpenedByDefault: false,
        id: 'delete-domain-modal'
    }), [])

    const fetchDomains = useCallback(async () => {
        if (!orgId) return

        setLoading(true)
        setError(null)
        try {
            const skip = (currentPage - 1) * pageSize
            const sortBy = sortColumn ? DOMAIN_SORT_FIELD_MAP[sortColumn] : undefined
            const sortOrder = sortDirection ?? undefined
            const [domainsResult, allDomains] = await Promise.all([
                domainsService.getDomains(orgId, { skip, limit: pageSize, sort_by: sortBy, sort_order: sortOrder }),
                domainsService.getDomains(orgId)
            ])
            setDomains(domainsResult.domains)
            setTotalDomains(allDomains.total)
        } catch (error) {
            console.error('Failed to fetch domains:', error)
            setError(error instanceof Error ? error : new Error(String(error)))
        } finally {
            setLoading(false)
        }
    }, [orgId, currentPage, sortColumn, sortDirection])

    useEffect(() => {
        fetchDomains()
    }, [fetchDomains, refreshTrigger])

    const showToast = (message: string, severity: 'success' | 'error' = 'error') => {
        setToastMessage({ message, severity })
        setTimeout(() => {
            setToastMessage(null)
        }, 5000)
    }

    const handleDeleteClick = (domain: Domain) => {
        setDomainToDelete(domain)
        deleteModal.open()
    }

    const confirmDelete = async () => {
        if (!domainToDelete) return

        try {
            await domainsService.deleteDomain(domainToDelete.domain_id)
            showToast('Nom de domaine supprimé avec succès', 'success')
            // If current page becomes empty after deletion, go to previous page
            if (domains.length === 1 && currentPage > 1) {
                setCurrentPage(currentPage - 1)
            } else {
                await fetchDomains()
            }
            setDomainToDelete(null)
            deleteModal.close()
        } catch (error) {
            console.error('Failed to delete domain:', error)
            const errorMessage = error instanceof Error ? error.message : String(error)
            showToast(`Erreur: ${errorMessage}`, 'error')
        }
    }

    // Reset to page 1 when search term changes
    useEffect(() => {
        if (!searchTerm.trim() && currentPage !== 1) {
            setCurrentPage(1)
        }
    }, [searchTerm])

    // Filter domains by search term
    const filteredDomains = useMemo(() => {
        if (!searchTerm.trim()) {
            return domains
        }

        const searchLower = searchTerm.toLowerCase().trim()
        return domains.filter(domain =>
            domain.domain_name.toLowerCase().includes(searchLower)
        )
    }, [domains, searchTerm])

    const handleSort = (column: SortColumn) => {
        if (sortColumn === column) {
            // Toggle direction if clicking the same column
            if (sortDirection === 'asc') {
                setSortDirection('desc')
            } else if (sortDirection === 'desc') {
                setSortDirection(null)
                setSortColumn(null)
            } else {
                setSortDirection('asc')
            }
        } else {
            // New column, start with ascending
            setSortColumn(column)
            setSortDirection('asc')
        }
    }

    return (
        <div className="">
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

            <DeleteDomainModal
                modal={deleteModal}
                domain={domainToDelete}
                onConfirm={confirmDelete}
                onCancel={() => {
                    setDomainToDelete(null)
                    deleteModal.close()
                }}
            />

            {loading && <p>Chargement...</p>}
            {error && (
                <Alert
                    severity="error"
                    title="Erreur"
                    description={`Erreur lors du chargement des données: ${error.message}`}
                    className="fr-mb-4w"
                />
            )}

            {!loading && !error && (
                <>
                    {domains.length === 0 ? (
                        <Alert
                            severity="info"
                            title="Aucun nom de domaine"
                            description="Cette organisation n'a pas encore de noms de domaine associés."
                            className="fr-mb-4w"
                        />
                    ) : (
                        <>
                            {/* Search Bar - aligned to the right */}
                            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1.5rem' }}>
                                <div style={{ maxWidth: '500px', width: '100%' }}>
                                    <Input
                                        label=""
                                        iconId="fr-icon-search-line"
                                        nativeInputProps={{
                                            type: 'text',
                                            value: searchTerm,
                                            onChange: (e) => setSearchTerm(e.target.value),
                                            placeholder: 'Rechercher un nom de domaine...'
                                        }}
                                    />
                                </div>
                            </div>

                            {filteredDomains.length === 0 ? (
                                <Alert
                                    severity="info"
                                    title="Aucun résultat"
                                    description="Aucun nom de domaine ne correspond à votre recherche."
                                    className="fr-mb-4w"
                                />
                            ) : (
                                <>
                                    <DomainsTable
                                        domains={filteredDomains}
                                        sortColumn={sortColumn}
                                        sortDirection={sortDirection}
                                        onSort={handleSort}
                                        onDeleteDomain={handleDeleteClick}
                                        isReadOnlyMode={isReadOnlyMode}
                                    />
                                    {!searchTerm && totalDomains > 0 && (
                                        <Pagination
                                            currentPage={currentPage}
                                            totalItems={totalDomains}
                                            pageSize={pageSize}
                                            onPageChange={setCurrentPage}
                                        />
                                    )}
                                </>
                            )}
                        </>
                    )}
                </>
            )}
        </div>
    )
}

