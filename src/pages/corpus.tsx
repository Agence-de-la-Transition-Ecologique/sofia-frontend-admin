import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { Card } from '@codegouvfr/react-dsfr/Card'
import type { Corpus } from '@/interfaces/corpus'
import type { Organization } from '@/interfaces/organization'
import { Button } from '@codegouvfr/react-dsfr/Button'
import { createModal } from '@codegouvfr/react-dsfr/Modal'
import { Input } from '@codegouvfr/react-dsfr/Input'
import { Alert } from '@codegouvfr/react-dsfr/Alert'
import { Tooltip } from '@codegouvfr/react-dsfr/Tooltip'
import { Tag } from '@codegouvfr/react-dsfr/Tag'
import { Badge } from '@codegouvfr/react-dsfr/Badge'
import organizationsService from '@/services/organizations-service'
import corpusService from '@/services/corpus-service'
import { sortOrganizationsByDisplayOrder, sortOrganizationsWithUserFirst } from '@/lib/organization-order'

export function Corpus() {
    const navigate = useNavigate()
    const { currentUser } = useAuth()
    const [name, setName] = useState('')
    const [description, setDescription] = useState('')
    const [editingCorpus, setEditingCorpus] = useState<Corpus | null>(null)
    const [openMenuId, setOpenMenuId] = useState<string | null>(null)
    const [organizations, setOrganizations] = useState<Organization[]>([])
    const [corpuses, setCorpuses] = useState<Corpus[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<Error | null>(null)
    const [selectedOrganizationId, setSelectedOrganizationId] = useState<string | null>(null)
    const [corpusToDelete, setCorpusToDelete] = useState<Corpus | null>(null)
    const [toastMessage, setToastMessage] = useState<{ message: string; severity: 'success' | 'error' } | null>(null)

    const modal = useMemo(() => createModal({
        isOpenedByDefault: false,
        id: 'add-corpus-modal'
    }), [])

    const deleteModal = useMemo(() => createModal({
        isOpenedByDefault: false,
        id: 'delete-corpus-modal'
    }), [])

    const handleEdit = (corpus: Corpus) => {
        setEditingCorpus(corpus)
        setName(corpus.name)
        setDescription(corpus.description)
        setOpenMenuId(null)
        setError(null)
        modal.open()
    }

    const handleDeleteClick = (corpus: Corpus) => {
        setCorpusToDelete(corpus)
        setOpenMenuId(null)
        deleteModal.open()
    }

    const confirmDelete = async () => {
        if (!corpusToDelete) return

        try {
            await corpusService.delete(corpusToDelete.corpus_id)
            showToast('Corpus supprimé avec succès', 'success')
            // Refresh the list
            await fetchData()
            setCorpusToDelete(null)
            deleteModal.close()
        } catch (error) {
            console.error('Failed to delete corpus:', error)
            const errorMessage = error instanceof Error ? error.message : String(error)
            showToast(`Erreur: ${errorMessage}`, 'error')
        }
    }

    const cancelDelete = () => {
        setCorpusToDelete(null)
        deleteModal.close()
    }

    const fetchData = async () => {
        setLoading(true)
        setError(null)
        try {
            const [orgsData, corpusesData] = await Promise.all([
                organizationsService.getAll(),
                corpusService.getAll()
            ])
            setOrganizations(sortOrganizationsByDisplayOrder(orgsData))
            setCorpuses(corpusesData)
        } catch (error) {
            console.error('Failed to fetch data:', error)
            setError(error instanceof Error ? error : new Error(String(error)))
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchData()
    }, [])

    // Check user roles
    const hasCorpusManagerRole = useMemo(() => {
        return currentUser?.roles?.some(role => role.role_name === 'CORPUS_MANAGER') ?? false
    }, [currentUser])

    const hasProductOwnerRole = useMemo(() => {
        return currentUser?.roles?.some(role => role.role_name === 'PRODUCT_OWNER') ?? false
    }, [currentUser])

    // PRODUCT_OWNER without CORPUS_MANAGER has read-only access to all organizations
    const isReadOnlyMode = hasProductOwnerRole && !hasCorpusManagerRole

    // Get organization IDs where user is CORPUS_MANAGER
    const corpusManagerOrgIds = useMemo(() => {
        if (!currentUser?.roles) return new Set<string>()
        return new Set(
            currentUser.roles
                .filter(role => role.role_name === 'CORPUS_MANAGER')
                .map(role => role.org_id)
        )
    }, [currentUser])

    // Separate organizations into two groups
    // For PRODUCT_OWNER without CORPUS_MANAGER, all organizations go to baseDocumentaire
    const { myCorpusOrganizations, baseDocumentaireOrganizations } = useMemo(() => {
        const myCorpus: Organization[] = []
        const baseDocumentaire: Organization[] = []

        if (isReadOnlyMode) {
            // PRODUCT_OWNER without CORPUS_MANAGER: all organizations are read-only
            return {
                myCorpusOrganizations: [],
                baseDocumentaireOrganizations: sortOrganizationsWithUserFirst(organizations, currentUser?.org_id)
            }
        }

        organizations.forEach(org => {
            if (corpusManagerOrgIds.has(org.org_id)) {
                myCorpus.push(org)
            } else {
                baseDocumentaire.push(org)
            }
        })

        return {
            myCorpusOrganizations: myCorpus,
            baseDocumentaireOrganizations: sortOrganizationsWithUserFirst(baseDocumentaire, currentUser?.org_id)
        }
    }, [organizations, corpusManagerOrgIds, isReadOnlyMode, currentUser])

    // Group corpuses by organization for "Mon Corpus"
    const myCorpusByOrganization = useMemo(() => {
        const grouped: Record<string, { organization: Organization; corpuses: Corpus[] }> = {}

        myCorpusOrganizations.forEach(org => {
            grouped[org.org_id] = {
                organization: org,
                corpuses: corpuses.filter(corpus => corpus.organization_id === org.org_id)
            }
        })

        return grouped
    }, [myCorpusOrganizations, corpuses])

    // Group corpuses by organization for "Base documentaire"
    const baseDocumentaireByOrganization = useMemo(() => {
        const grouped: Record<string, { organization: Organization; corpuses: Corpus[] }> = {}

        baseDocumentaireOrganizations.forEach(org => {
            grouped[org.org_id] = {
                organization: org,
                corpuses: corpuses.filter(corpus => corpus.organization_id === org.org_id)
            }
        })

        return grouped
    }, [baseDocumentaireOrganizations, corpuses])

    const showToast = (message: string, severity: 'success' | 'error' = 'error') => {
        setToastMessage({ message, severity })
        // Auto-dismiss after 5 seconds
        setTimeout(() => {
            setToastMessage(null)
        }, 5000)
    }

    const handleSubmit = async () => {
        // Validate that name is not empty or only whitespace
        const trimmedName = name?.trim()
        if (!trimmedName) {
            showToast('Le nom du corpus est obligatoire')
            return
        }

        try {
            if (editingCorpus) {
                await corpusService.update(editingCorpus.corpus_id, { name: name.trim(), description })
                showToast('Corpus modifié avec succès', 'success')
            } else {
                if (!selectedOrganizationId) {
                    throw new Error('No organization selected')
                }
                await corpusService.create({
                    name: name.trim(),
                    description,
                    organization_id: selectedOrganizationId
                })
                showToast('Corpus ajouté avec succès', 'success')
            }
            // Refresh the list
            await fetchData()
            // Reset form
            setName('')
            setDescription('')
            setEditingCorpus(null)
            setSelectedOrganizationId(null)
            setError(null)
            modal.close()
        } catch (error) {
            console.error('Failed to save corpus:', error)
            const errorMessage = error instanceof Error ? error.message : String(error)
            showToast(`Erreur: ${errorMessage}`, 'error')
        }
    }

    const handleCancel = () => {
        setName('')
        setDescription('')
        setEditingCorpus(null)
        setSelectedOrganizationId(null)
        setError(null)
        modal.close()
    }

    const handleAddCorpus = (organizationId: string) => {
        setSelectedOrganizationId(organizationId)
        setEditingCorpus(null)
        setName('')
        setDescription('')
        setError(null)
        modal.open()
    }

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

            <modal.Component
                title={
                    <>
                        {editingCorpus ? "Editer votre corpus" : "Ajouter un nouveau corpus"}
                        <p className="fr-text--sm fr-text--mention-grey fr-mt-1w fr-mb-0">
                            {editingCorpus ? "Editer le corpus en mettant a jour les informations actuelles" : "Creer un nouveau corpus pour organiser vos données ou documents."}
                        </p>
                    </>
                }
                buttons={[
                    {
                        children: 'Annuler',
                        priority: 'secondary',
                        onClick: handleCancel
                    },
                    {
                        children: editingCorpus ? 'Valider' : 'Ajouter corpus',
                        onClick: handleSubmit,
                        disabled: !name?.trim()
                    }
                ]}
            >
                <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}>
                    <Input
                        label="Nom du corpus *"
                        nativeInputProps={{
                            value: name,
                            onChange: (e) => setName(e.target.value),
                            required: true,
                            minLength: 1,
                            pattern: ".*\\S+.*"
                        }}
                        className="fr-mb-3w"
                    />
                    <Input
                        label="Description"
                        textArea
                        nativeTextAreaProps={{
                            value: description,
                            onChange: (e) => setDescription(e.target.value),
                            rows: 4
                        }}
                    />
                </form>
            </modal.Component>

            <deleteModal.Component
                title="Supprimer le corpus"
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
                    Êtes-vous sûr de vouloir supprimer le corpus <strong>{corpusToDelete?.name}</strong> ?
                </p>
                <p className="fr-text--sm fr-text--mention-grey">
                    Cette action est irréversible.
                </p>
            </deleteModal.Component>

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
                    {/* Mon Corpus Section */}
                    {Object.keys(myCorpusByOrganization).length > 0 && (
                        <div className="fr-mb-6w">
                            <h2 className="fr-h3 gradient-title">Mon Corpus</h2>
                            <p className="fr-text--sm fr-mb-4w fr-text--mention-grey">Gérez l’ensemble de vos corpus publiés • <strong>{Object.keys(myCorpusByOrganization).length}</strong> organisations • <strong>{Object.values(myCorpusByOrganization).reduce((acc, { corpuses }) => acc + corpuses.length, 0)}</strong> corpus publiés avec droits d’administrateur
                            </p>
                            {Object.values(myCorpusByOrganization).map(({ organization, corpuses }) => (
                                <div key={organization.org_id} className="fr-mb-6w">
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                                        <div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                                <h3 className="fr-h6 fr-mb-0" style={{ color: 'var(--blue-france-sun-113-625)' }}>{organization.organization_name}</h3>
                                                <Tag small iconId="fr-icon-leaf-fill" nativeButtonProps={{ style: { backgroundColor: 'var(--green-tilleul-verveine-975-75-hover)', color: 'var(--grey-113-625)' } }}>Admin</Tag>
                                            </div>
                                            {corpuses.length > 0 && <p className="fr-text--sm fr-text--mention-grey">{corpuses.length} corpus</p>}
                                        </div>
                                        <Button
                                            iconId="fr-icon-government-line"
                                            onClick={() => handleAddCorpus(organization.org_id)}
                                            priority="secondary"
                                        >
                                            Ajouter un corpus
                                        </Button>
                                    </div>
                                    {corpuses.length === 0 ? (
                                        <p className="fr-text--sm fr-text--mention-grey">Aucun corpus pour cette organisation</p>
                                    ) : (
                                        <div className="fr-grid-row fr-grid-row--gutters">
                                            {corpuses.map((corpus) => (
                                                <div
                                                    key={corpus.corpus_id}
                                                    className="fr-col-12 fr-col-md-6 fr-col-lg-3 corpus-card-clickable"
                                                    style={{ cursor: 'pointer', display: 'flex', height: '100%' }}
                                                    onClick={(e: React.MouseEvent<HTMLDivElement>) => {
                                                        e.preventDefault();
                                                        navigate(`/base-documentaire/${corpus.corpus_id}`);
                                                    }}
                                                >
                                                    <Card
                                                        border={false}
                                                        style={{ display: 'flex', flexDirection: 'column', flex: 1 }}
                                                        title={
                                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', width: '100%', gap: '0.5rem' }}>
                                                                <div
                                                                    style={{
                                                                        minWidth: 0,
                                                                        maxWidth: 'calc(100% - 3rem)',
                                                                        overflow: 'hidden',
                                                                        flex: '1 1 0%'
                                                                    }}
                                                                >
                                                                    <Tooltip
                                                                        kind="hover"
                                                                        title={corpus.name}

                                                                    >
                                                                        <span
                                                                            style={{
                                                                                overflow: 'hidden',
                                                                                textOverflow: 'ellipsis',
                                                                                whiteSpace: 'nowrap',
                                                                                color: 'var(--blue-france-sun-113-625)',
                                                                                display: 'block',
                                                                                width: '100%'
                                                                            }}
                                                                            className="fr-text--lg"
                                                                        >
                                                                            {corpus.name}
                                                                        </span>
                                                                    </Tooltip>
                                                                </div>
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
                                                                            style: {
                                                                                transform: 'rotate(90deg)',
                                                                                color: 'var(--text-default-grey)',
                                                                                height: '16px'
                                                                            }
                                                                        }}
                                                                        onClick={(e) => {
                                                                            e.preventDefault()
                                                                            e.stopPropagation()
                                                                            setOpenMenuId(openMenuId === corpus.corpus_id ? null : corpus.corpus_id)
                                                                        }}
                                                                    />
                                                                    {openMenuId === corpus.corpus_id && (
                                                                        <div
                                                                            data-menu-container
                                                                            onClick={(e) => {
                                                                                e.preventDefault()
                                                                                e.stopPropagation()
                                                                            }}
                                                                            style={{
                                                                                position: 'absolute',
                                                                                bottom: '100%',
                                                                                left: 0,
                                                                                marginTop: '0.5rem',
                                                                                backgroundColor: 'var(--background-default-grey)',
                                                                                border: '1px solid var(--border-default-grey)',
                                                                                borderRadius: '4px',
                                                                                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
                                                                                zIndex: 1000,
                                                                                minWidth: '120px'
                                                                            }}
                                                                        >
                                                                            <Button
                                                                                iconId="fr-icon-edit-box-line"
                                                                                iconPosition="left"
                                                                                priority="tertiary no outline"
                                                                                onClick={(e) => {
                                                                                    e.preventDefault()
                                                                                    e.stopPropagation()
                                                                                    handleEdit(corpus)
                                                                                }}
                                                                                nativeButtonProps={{
                                                                                    style: {
                                                                                        width: '100%',
                                                                                        justifyContent: 'flex-start',
                                                                                        padding: '0.75rem 1rem',
                                                                                        fontSize: '0.875rem',
                                                                                        color: 'var(--text-default-grey)'
                                                                                    }
                                                                                }}
                                                                            >
                                                                                Editer
                                                                            </Button>
                                                                            {!corpus.hash_token && (
                                                                                <div style={{ borderTop: '1px solid var(--border-default-grey)' }}>
                                                                                    <Button
                                                                                        iconId="fr-icon-delete-line"
                                                                                        iconPosition="left"
                                                                                        priority="tertiary no outline"
                                                                                        onClick={(e) => {
                                                                                            e.preventDefault()
                                                                                            e.stopPropagation()
                                                                                            handleDeleteClick(corpus)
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
                                                                            )}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        }
                                                        desc={
                                                            corpus.description ? (
                                                                <Tooltip kind="hover" title={corpus.description}>
                                                                    <div
                                                                        style={{
                                                                            overflow: 'hidden',
                                                                            textOverflow: 'ellipsis',
                                                                            display: '-webkit-box',
                                                                            WebkitLineClamp: 1,
                                                                            WebkitBoxOrient: 'vertical',
                                                                            wordBreak: 'break-word'
                                                                        }}
                                                                    >
                                                                        {corpus.description}
                                                                    </div>
                                                                </Tooltip>
                                                            ) : undefined
                                                        }
                                                        footer={
                                                            <>
                                                                <div
                                                                    className="fr-text--xs fr-text--mention-grey"
                                                                    style={{
                                                                        overflow: 'hidden',
                                                                        textOverflow: 'ellipsis',
                                                                        whiteSpace: 'nowrap',
                                                                        width: '100%',
                                                                        minWidth: 0,
                                                                        maxWidth: '100%'
                                                                    }}
                                                                >
                                                                    Créé par {corpus.user_name}
                                                                </div>
                                                                <div style={{ display: 'flex', alignItems: 'end', gap: '0.5rem' }}>
                                                                    {corpus.hash_token && (
                                                                        <div style={{ marginTop: '0.25rem' }}>
                                                                            <Badge severity="info" small noIcon>
                                                                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                                                                                    <span className="fr-icon-refresh-line fr-icon--sm" aria-hidden="true" />
                                                                                    API
                                                                                </span>
                                                                            </Badge>
                                                                        </div>
                                                                    )}
                                                                    <span className="fr-text--sm fr-text--mention-grey">
                                                                        <strong>{corpus.documents_count} documents </strong>
                                                                    </span>
                                                                </div>
                                                            </>
                                                        }
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Base documentaire Section */}
                    {Object.keys(baseDocumentaireByOrganization).length > 0 && (
                        <div className="fr-mb-6w">
                            <h2 className="fr-h3 gradient-title">
                                {isReadOnlyMode ? 'Base documentaire' : 'Autres bases documentaires'}
                            </h2>
                            <p className="fr-text--sm fr-text--mention-grey">
                                {isReadOnlyMode
                                    ? <>Retrouvez l'ensemble des publications de toutes les organisations, droits de consultation seulement • <strong>{Object.keys(baseDocumentaireByOrganization).length}</strong> organisations • <strong>{Object.values(baseDocumentaireByOrganization).reduce((acc, { corpuses }) => acc + corpuses.length, 0)}</strong> corpus publiés</>
                                    : <>Retrouvez l'ensemble des publications des autres organisations, droits de consultation seulement • <strong>{Object.keys(baseDocumentaireByOrganization).length}</strong> organisations • <strong>{Object.values(baseDocumentaireByOrganization).reduce((acc, { corpuses }) => acc + corpuses.length, 0)}</strong> corpus publiés</>
                                }
                            </p>
                            {Object.values(baseDocumentaireByOrganization).map(({ organization, corpuses }) => (
                                <div key={organization.org_id} className="fr-mb-6w">
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                        <h3 className="fr-h6 fr-mb-0" style={{ color: 'var(--blue-france-sun-113-625)' }}>{organization.organization_name}</h3>
                                        <Tag small iconId="fr-icon-eye-line" nativeButtonProps={{ style: { backgroundColor: 'var(--green-archipel-975-75-hover)', color: 'var(--grey-113-625)' } }}>Lecture seule</Tag>
                                    </div>
                                    <p className="fr-text--sm fr-text--mention-grey">{corpuses.length} corpus</p>
                                    {corpuses.length > 0 && (
                                        <div className="fr-grid-row fr-grid-row--gutters">
                                            {corpuses.map((corpus) => (
                                                <div
                                                    key={corpus.corpus_id}
                                                    className="fr-col-12 fr-col-md-6 fr-col-lg-3 corpus-card-clickable"
                                                    style={{ cursor: 'pointer', display: 'flex', height: '100%' }}
                                                    onClick={(e: React.MouseEvent<HTMLDivElement>) => {
                                                        e.preventDefault();
                                                        navigate(`/base-documentaire/${corpus.corpus_id}`);
                                                    }}
                                                >
                                                    <Card
                                                        border={false}
                                                        style={{ display: 'flex', flexDirection: 'column', flex: 1 }}
                                                        title={
                                                            <>
                                                                <Tooltip
                                                                    kind="hover"
                                                                    title={corpus.name}
                                                                >
                                                                    <span style={{ color: 'var(--blue-france-sun-113-625)' }} className="fr-text--lg">{corpus.name}</span>
                                                                </Tooltip>
                                                            </>
                                                        }
                                                        desc={
                                                            corpus.description ? (
                                                                <Tooltip kind="hover" title={corpus.description}>
                                                                    <div
                                                                        style={{
                                                                            overflow: 'hidden',
                                                                            textOverflow: 'ellipsis',
                                                                            display: '-webkit-box',
                                                                            WebkitLineClamp: 1,
                                                                            WebkitBoxOrient: 'vertical',
                                                                            wordBreak: 'break-word'
                                                                        }}
                                                                    >
                                                                        {corpus.description}
                                                                    </div>
                                                                </Tooltip>
                                                            ) : undefined
                                                        }
                                                        footer={
                                                            <>
                                                                <div
                                                                    className="fr-text--xs fr-text--mention-grey"
                                                                    style={{
                                                                        overflow: 'hidden',
                                                                        textOverflow: 'ellipsis',
                                                                        whiteSpace: 'nowrap',
                                                                        width: '100%',
                                                                        minWidth: 0,
                                                                        maxWidth: '100%'
                                                                    }}
                                                                >
                                                                    Créé par {corpus.user_name}
                                                                </div>
                                                                <div style={{ display: 'flex', alignItems: 'end', gap: '0.5rem' }}>
                                                                    {corpus.hash_token && (
                                                                        <div style={{ marginTop: '0.25rem' }}>
                                                                            <Badge severity="info" small noIcon>
                                                                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                                                                                    <span className="fr-icon-refresh-line fr-icon--sm" aria-hidden="true" />
                                                                                    API
                                                                                </span>
                                                                            </Badge>
                                                                        </div>
                                                                    )}
                                                                    <span className="fr-text--sm fr-text--mention-grey">
                                                                        <strong>{corpus.documents_count} documents </strong>
                                                                    </span>
                                                                </div>
                                                            </>
                                                        }
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    )
}
