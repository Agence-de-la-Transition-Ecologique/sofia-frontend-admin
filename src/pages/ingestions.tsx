import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { Card } from '@codegouvfr/react-dsfr/Card'
import { Alert } from '@codegouvfr/react-dsfr/Alert'
import { Badge } from '@codegouvfr/react-dsfr/Badge'
import { Tabs } from '@codegouvfr/react-dsfr/Tabs'
import type { FrIconClassName } from '@codegouvfr/react-dsfr'
import type { IngestionBatch } from '@/services/ingestion-service'
import ingestionService from '@/services/ingestion-service'
import { formatDate } from '@/lib/date-utils'

const PAGE_SIZE = 100

type IngestionTab = 'classic' | 'interop'

const TAB_CONFIG: { tabId: IngestionTab; label: string; iconId: FrIconClassName; api_managed_only: boolean }[] = [
    {
        tabId: 'classic',
        label: 'Ingestion manuelle',
        iconId: 'fr-icon-file-text-line',
        api_managed_only: false,
    },
    {
        tabId: 'interop',
        label: 'Ingestion par API',
        iconId: 'fr-icon-refresh-line',
        api_managed_only: true,
    },
]

export function Ingestions() {
    const navigate = useNavigate()
    const { currentUser } = useAuth()
    const [activeTab, setActiveTab] = useState<IngestionTab>('classic')
    const [ingestionBatches, setIngestionBatches] = useState<IngestionBatch[]>([])
    const [totalCount, setTotalCount] = useState(0)
    const [skip, setSkip] = useState(0)
    const [loading, setLoading] = useState(true)
    const [loadingMore, setLoadingMore] = useState(false)
    const [error, setError] = useState<Error | null>(null)
    const sentinelRef = useRef<HTMLDivElement>(null)

    const orgIds = useMemo(() => {
        if (!currentUser?.roles) return [] as string[]
        return currentUser.roles
            .filter(role => role.role_name === 'CORPUS_MANAGER')
            .map(role => role.org_id)
    }, [currentUser])

    const fetchPage = useCallback(async (currentSkip: number, append: boolean) => {
        const tabConfig = TAB_CONFIG.find(t => t.tabId === activeTab)!
        if (append) {
            setLoadingMore(true)
        } else {
            setLoading(true)
            setError(null)
        }
        try {
            const result = await ingestionService.getPaginated({
                organizationIds: orgIds,
                skip: currentSkip,
                limit: PAGE_SIZE,
                ingestion_status: 'completed',
                api_managed_only: tabConfig.api_managed_only,
            })
            setTotalCount(result.total_count)
            const newItems = result.items ?? []
            if (append) {
                setIngestionBatches(prev => [...prev, ...newItems])
            } else {
                setIngestionBatches(newItems)
            }
            setSkip(currentSkip + newItems.length)
        } catch (err) {
            console.error('Failed to fetch ingestions:', err)
            setError(err instanceof Error ? err : new Error(String(err)))
        } finally {
            setLoading(false)
            setLoadingMore(false)
        }
    }, [orgIds, activeTab])

    // Reset and load first page whenever filters/user/tab change
    useEffect(() => {
        if (!currentUser) return
        setSkip(0)
        setIngestionBatches([])
        setTotalCount(0)
        fetchPage(0, false)
    }, [fetchPage, currentUser])

    // Infinite scroll: observe sentinel element
    useEffect(() => {
        const sentinel = sentinelRef.current
        if (!sentinel) return

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting && !loading && !loadingMore && skip < totalCount) {
                    fetchPage(skip, true)
                }
            },
            { threshold: 0.1 }
        )
        observer.observe(sentinel)
        return () => observer.disconnect()
    }, [loading, loadingMore, skip, totalCount, fetchPage])

    const handleTabChange = (tabId: string) => {
        setActiveTab(tabId as IngestionTab)
    }

    const batchList = (
        <>
            {loading ? (
                <p className="fr-text--sm fr-text--mention-grey fr-mt-3w">Chargement…</p>
            ) : error ? (
                <Alert
                    severity="error"
                    title="Erreur"
                    description={`Erreur lors du chargement des données : ${error.message}`}
                />
            ) : ingestionBatches.length === 0 ? (
                <Alert
                    severity="info"
                    title="Aucune ingestion"
                    description={
                        activeTab === 'classic'
                            ? 'Aucune ingestion Excel trouvée pour vos corpus.'
                            : 'Aucune ingestion API trouvée pour vos corpus interop.'
                    }
                />
            ) : (
                <>
                    <div className="fr-grid-row fr-grid-row--gutters">
                        {ingestionBatches.map((batch) => (
                            <div
                                key={batch.ingestion_id}
                                className="fr-col-12 fr-col-md-6 fr-col-lg-3 corpus-card-clickable"
                                style={{ cursor: 'pointer' }}
                                onClick={() => navigate(`/ingestions/${batch.ingestion_id}`)}
                            >
                                <Card
                                    border={false}
                                    style={{ backgroundColor: 'var(--blue-ecume-975-75-hover)', border: 'none' }}
                                    title={
                                        <span style={{ color: 'var(--blue-france-sun-113-625)' }}>
                                            Le {formatDate(batch.created_at)}
                                        </span>
                                    }
                                    desc={
                                        <div className="fr-text--sm fr-mb-2w" style={{
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                            display: '-webkit-box',
                                            WebkitLineClamp: 1,
                                            WebkitBoxOrient: 'vertical',
                                            wordBreak: 'break-word'
                                        }}>
                                            <strong>{batch.corpus_name || 'Corpus inconnu'}</strong>
                                        </div>
                                    }
                                    footer={
                                        <>
                                            {batch.ingested_by && (
                                                <div className="fr-text--sm fr-text--mention-grey" style={{
                                                    overflow: 'hidden',
                                                    textOverflow: 'ellipsis',
                                                    whiteSpace: 'nowrap',
                                                    width: '100%',
                                                    minWidth: 0,
                                                    maxWidth: '100%'
                                                }}>
                                                    Fait par {batch.ingested_by}
                                                </div>
                                            )}
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                                {batch.document_count !== undefined && (
                                                    <span className="fr-text--sm fr-text--mention-grey">
                                                        {batch.document_count} document{batch.document_count > 1 ? 's' : ''}
                                                    </span>
                                                )}
                                                {activeTab === 'interop' && (
                                                    <Badge severity="info" small noIcon>
                                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                                                            <span className="fr-icon-refresh-line fr-icon--sm" aria-hidden="true" />
                                                            API
                                                        </span>
                                                    </Badge>
                                                )}
                                            </div>
                                        </>
                                    }
                                />
                            </div>
                        ))}
                    </div>

                    {/* Sentinel element – triggers next page load when scrolled into view */}
                    <div ref={sentinelRef} style={{ height: 1 }} />

                    {loadingMore && (
                        <p className="fr-text--sm fr-text--mention-grey fr-mt-2w" style={{ textAlign: 'center' }}>
                            Chargement…
                        </p>
                    )}
                </>
            )}
        </>
    )

    return (
        <div className="fr-container">
            <h2 className="fr-h3 gradient-title fr-mb-2w">Historique dans mon corpus</h2>

            <Tabs
                tabs={TAB_CONFIG.map(({ tabId, label, iconId }) => ({ tabId, label, iconId }))}
                selectedTabId={activeTab}
                onTabChange={handleTabChange}
            >
                {batchList}
            </Tabs>
        </div>
    )
}
