import { useState, useEffect, useMemo, useRef } from 'react'
import { Button } from '@codegouvfr/react-dsfr/Button'
import { Alert } from '@codegouvfr/react-dsfr/Alert'
import { Tag } from '@codegouvfr/react-dsfr/Tag'
import { createModal } from '@codegouvfr/react-dsfr/Modal'
import organizationsService from '@/services/organizations-service'
import usersService from '@/services/users-service'
import type { OrganizationDetail } from '@/interfaces/organization'
import { OrganizationModal } from '@/components/organizations/OrganizationModal'
import { RemovePOModal } from '@/components/organizations/RemovePOModal'
import { sortOrganizationsByDisplayOrder } from '@/lib/organization-order'
import { buildRoleAssignmentEmail, buildRoleRemovalEmail } from '@/lib/email-templates'

export function Organizations() {
    const [organizations, setOrganizations] = useState<OrganizationDetail[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<Error | null>(null)
    const [toastMessage, setToastMessage] = useState<{ message: string; severity: 'success' | 'error' } | null>(null)
    const [organizationName, setOrganizationName] = useState('')
    const [productOwners, setProductOwners] = useState<string[]>([])
    const [poToRemove, setPoToRemove] = useState<{ userId: string; orgId: string; userEmail: string; orgName: string } | null>(null)
    const [addingPOForOrg, setAddingPOForOrg] = useState<string | null>(null)
    const [poEmailInput, setPoEmailInput] = useState('')
    const poInputRef = useRef<HTMLInputElement | null>(null)

    const modal = useMemo(() => createModal({
        isOpenedByDefault: false,
        id: 'organization-modal'
    }), [])

    const removePOModal = useMemo(() => createModal({
        isOpenedByDefault: false,
        id: 'remove-po-modal'
    }), [])

    const fetchOrganizations = async () => {
        setLoading(true)
        setError(null)
        try {
            const orgsData = await organizationsService.getAllWithDetails()
            setOrganizations(sortOrganizationsByDisplayOrder(orgsData))
        } catch (error) {
            console.error('Failed to fetch organizations:', error)
            setError(error instanceof Error ? error : new Error(String(error)))
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchOrganizations()
    }, [])

    const showToast = (message: string, severity: 'success' | 'error' = 'error') => {
        setToastMessage({ message, severity })
        setTimeout(() => {
            setToastMessage(null)
        }, 5000)
    }

    const handleAddOrganization = () => {
        setOrganizationName('')
        setProductOwners([])
        modal.open()
    }

    const handleSubmit = async () => {
        const trimmedName = organizationName.trim()
        if (!trimmedName) {
            showToast('Veuillez saisir un nom d\'organisation', 'error')
            return
        }

        try {
            const createdOrganization = await organizationsService.create({
                organization_name: trimmedName,
                product_owners: productOwners
            })

            if (productOwners.length > 0) {
                await Promise.allSettled(
                    productOwners.map(async (email) => {
                        const targetUser = await usersService.findAdminUserByEmail(email.trim().toLowerCase(), createdOrganization.org_id)
                        if (!targetUser) {
                            return
                        }

                        const { subject, body } = buildRoleAssignmentEmail('PRODUCT_OWNER', trimmedName)
                        await usersService.sendEmail(targetUser.user_id, { subject, body })
                    })
                )
            }

            showToast('Organisation créée avec succès', 'success')
            setOrganizationName('')
            setProductOwners([])
            modal.close()
            // Refresh the organizations list
            await fetchOrganizations()
        } catch (error) {
            console.error('Failed to create organization:', error)
            const errorMessage = error instanceof Error ? error.message : String(error)
            showToast(`Erreur: ${errorMessage}`, 'error')
        }
    }

    const handleCancel = () => {
        setOrganizationName('')
        setProductOwners([])
        modal.close()
    }

    const handleRemovePOClick = (userId: string, orgId: string, userEmail: string, orgName: string) => {
        // Find the organization to check PO count
        const org = organizations.find(o => o.org_id === orgId)
        const poCount = org?.po_users?.length || 0

        // Prevent deletion if this is the last PO
        if (poCount <= 1) {
            showToast('Vous ne pouvez pas supprimer ce Product Owner car il est le seul associé à cette organisation.', 'error')
            return
        }

        setPoToRemove({ userId, orgId, userEmail, orgName })
        removePOModal.open()
    }

    const handleConfirmRemovePO = async () => {
        if (!poToRemove) return

        // Double-check: prevent deletion if this is the last PO (safety check)
        const org = organizations.find(o => o.org_id === poToRemove.orgId)
        const poCount = org?.po_users?.length || 0

        if (poCount <= 1) {
            showToast('Vous ne pouvez pas supprimer ce Product Owner car il est le seul associé à cette organisation.', 'error')
            removePOModal.close()
            setPoToRemove(null)
            return
        }

        try {
            // Remove PRODUCT_OWNER role using removeUserRoles
            await usersService.removeUserRoles(poToRemove.userId, {
                org_id: poToRemove.orgId,
                role_names: ['PRODUCT_OWNER']
            })

            const { subject, body } = buildRoleRemovalEmail('PRODUCT_OWNER', poToRemove.orgName)
            await usersService.sendEmail(poToRemove.userId, { subject, body })

            showToast(`Product Owner ${poToRemove.userEmail} retiré avec succès`, 'success')
            removePOModal.close()
            setPoToRemove(null)
            // Refresh the organizations list
            await fetchOrganizations()
        } catch (error) {
            console.error('Failed to remove PO:', error)
            const errorMessage = error instanceof Error ? error.message : String(error)
            showToast(`Erreur: ${errorMessage}`, 'error')
        }
    }

    const handleCancelRemovePO = () => {
        setPoToRemove(null)
        removePOModal.close()
    }

    const handleAddPOClick = (orgId: string) => {
        setAddingPOForOrg(orgId)
        setPoEmailInput('')
        // Focus the input after it's rendered
        setTimeout(() => {
            if (poInputRef.current) {
                poInputRef.current.focus()
            }
        }, 0)
    }

    // Focus input when adding PO mode is activated
    useEffect(() => {
        if (addingPOForOrg && poInputRef.current) {
            poInputRef.current.focus()
        }
    }, [addingPOForOrg])

    const handleCancelAddPO = () => {
        setAddingPOForOrg(null)
        setPoEmailInput('')
    }

    const handleAddPO = async (orgId: string) => {
        const trimmedEmail = poEmailInput.trim().toLowerCase()
        if (!trimmedEmail) {
            showToast('Veuillez saisir une adresse email', 'error')
            return
        }

        // Basic email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailRegex.test(trimmedEmail)) {
            showToast('Veuillez saisir une adresse email valide', 'error')
            return
        }

        try {
            await usersService.addUserRoleByEmail({
                user_email: trimmedEmail,
                org_id: orgId,
                role_names: ['PRODUCT_OWNER']
            })

            const targetUser = await usersService.findAdminUserByEmail(trimmedEmail, orgId)
            if (targetUser) {
                const org = organizations.find(item => item.org_id === orgId)
                const orgName = org?.organization_name || orgId
                const { subject, body } = buildRoleAssignmentEmail('PRODUCT_OWNER', orgName)
                await usersService.sendEmail(targetUser.user_id, { subject, body })
            }

            showToast(`Product Owner ${trimmedEmail} ajouté avec succès`, 'success')
            setAddingPOForOrg(null)
            setPoEmailInput('')
            // Refresh the organizations list
            await fetchOrganizations()
        } catch (error) {
            console.error('Failed to add PO:', error)
            const errorMessage = error instanceof Error ? error.message : String(error)
            showToast(`Erreur: ${errorMessage}`, 'error')
        }
    }

    const handlePOEmailKeyPress = (e: React.KeyboardEvent<HTMLInputElement>, orgId: string) => {
        if (e.key === 'Enter') {
            e.preventDefault()
            handleAddPO(orgId)
        } else if (e.key === 'Escape') {
            handleCancelAddPO()
        }
    }

    return (
        <div className="fr-container">
            <style>{`
                .po-scrollable-container::-webkit-scrollbar {
                    height: 6px;
                }
                .po-scrollable-container::-webkit-scrollbar-track {
                    background: transparent;
                }
                .po-scrollable-container::-webkit-scrollbar-thumb {
                    background-color: var(--grey-925-125);
                    border-radius: 3px;
                }
                .po-scrollable-container::-webkit-scrollbar-thumb:hover {
                    background-color: var(--grey-850-200);
                }
            `}</style>
            <OrganizationModal
                modal={modal}
                organizationName={organizationName}
                onOrganizationNameChange={setOrganizationName}
                productOwners={productOwners}
                onProductOwnersChange={setProductOwners}
                onSubmit={handleSubmit}
                onCancel={handleCancel}
            />

            <RemovePOModal
                modal={removePOModal}
                userEmail={poToRemove?.userEmail || ''}
                organizationName={poToRemove?.orgName || ''}
                onConfirm={handleConfirmRemovePO}
                onCancel={handleCancelRemovePO}
            />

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

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
                <div>
                    <h3 className="fr-h3 gradient-title">
                        Gestion des organisations
                    </h3>
                    <p className="fr-text--sm fr-text--mention-grey">Retrouvez ici toutes les organisations enregistrées et les Product Owners associés.</p>
                </div>
                <Button
                    iconId="fr-icon-add-line"
                    priority="secondary"
                    onClick={handleAddOrganization}
                >
                    Ajouter une organisation
                </Button>
            </div>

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
                    {organizations.length === 0 ? (
                        <Alert
                            severity="info"
                            title="Aucune organisation"
                            description="Aucune organisation n'a été trouvée."
                        />
                    ) : (
                        <div>
                            {organizations.map((org, index) => (
                                <div key={org.org_id}>
                                    <div
                                        style={{
                                            padding: '1rem',
                                            paddingLeft: '0',
                                            borderBottom: index < organizations.length - 1 ? '1px solid var(--grey-925-125)' : 'none',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '1rem',
                                            minWidth: 0 // Allow flex items to shrink
                                        }}
                                    >
                                        <span className="fr-text--md" style={{ margin: 0, width: '180px', flexShrink: 0 }}>{org.organization_name}</span>
                                        <Tag
                                            small
                                            nativeButtonProps={{
                                                style: {
                                                    backgroundColor: 'var(--purple-glycine-975-75-hover)',
                                                    color: 'var(--purple-glycine-113-625)'
                                                }
                                            }}
                                        >
                                            {org.corpus_count} corpus
                                        </Tag>
                                        <Tag
                                            small
                                            nativeButtonProps={{
                                                style: {
                                                    backgroundColor: 'var(--blue-france-975-75-hover)',
                                                    color: 'var(--blue-france-113-625)'
                                                }
                                            }}
                                        >
                                            {org.documents_count} documents
                                        </Tag>
                                        <div
                                            style={{
                                                display: 'flex',
                                                gap: '0.5rem',
                                                alignItems: 'center',
                                                overflowX: 'auto',
                                                overflowY: 'hidden',
                                                flex: 1,
                                                minWidth: 0,
                                                scrollbarWidth: 'thin',
                                                scrollbarColor: 'var(--grey-925-125) transparent',
                                                paddingBottom: '0.25rem' // Space for scrollbar
                                            }}
                                            className="po-scrollable-container"
                                        >
                                            {org.po_users && org.po_users.length > 0 && org.po_users.map((poUser) => {
                                                const isLastPO = org.po_users.length === 1
                                                return (
                                                    <div
                                                        key={poUser.user_id}
                                                        style={{
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            gap: '0.5rem',
                                                            backgroundColor: 'var(--green-bourgeon-950-100)',
                                                            color: 'var(--green-bourgeon-113-625)',
                                                            padding: '0.125rem 0.5rem',
                                                            borderRadius: '0.75rem',
                                                            fontSize: '0.75rem',
                                                            lineHeight: '1.25rem',
                                                            flexShrink: 0
                                                        }}
                                                    >
                                                        <span>PO : {poUser.user_email}</span>
                                                        {!isLastPO && (
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation()
                                                                    handleRemovePOClick(poUser.user_id, org.org_id, poUser.user_email, org.organization_name)
                                                                }}
                                                                style={{
                                                                    background: 'none',
                                                                    border: 'none',
                                                                    padding: 0,
                                                                    margin: 0,
                                                                    cursor: 'pointer',
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    color: 'inherit',
                                                                    lineHeight: 1,
                                                                    opacity: 0.8
                                                                }}
                                                                onMouseEnter={(e) => {
                                                                    e.currentTarget.style.opacity = '1'
                                                                }}
                                                                onMouseLeave={(e) => {
                                                                    e.currentTarget.style.opacity = '0.8'
                                                                }}
                                                                title="Retirer le Product Owner"
                                                                aria-label="Retirer le Product Owner"
                                                            >
                                                                <i className="fr-icon-close-line" aria-hidden="true" />
                                                            </button>
                                                        )}
                                                    </div>
                                                )
                                            })}
                                            {addingPOForOrg === org.org_id ? (
                                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                                                    <input
                                                        type="email"
                                                        value={poEmailInput}
                                                        onChange={(e) => setPoEmailInput(e.target.value)}
                                                        onKeyDown={(e) => handlePOEmailKeyPress(e, org.org_id)}
                                                        onBlur={() => {
                                                            // Only cancel if input is empty
                                                            if (!poEmailInput.trim()) {
                                                                handleCancelAddPO()
                                                            }
                                                        }}
                                                        placeholder="email@exemple.fr"
                                                        ref={poInputRef}
                                                        style={{
                                                            width: '200px',
                                                            fontSize: '0.875rem',
                                                            padding: '0.5rem',
                                                            border: '1px solid var(--grey-925-125)',
                                                            borderRadius: '0.25rem',
                                                            fontFamily: 'inherit',
                                                            flexShrink: 0
                                                        }}
                                                    />
                                                    <Button
                                                        iconId="fr-icon-check-line"
                                                        priority="tertiary no outline"
                                                        size="small"
                                                        onClick={() => handleAddPO(org.org_id)}
                                                        title="Confirmer"
                                                    />
                                                    <Button
                                                        iconId="fr-icon-close-line"
                                                        priority="tertiary no outline"
                                                        size="small"
                                                        onClick={handleCancelAddPO}
                                                        title="Annuler"
                                                    />
                                                </div>
                                            ) : (
                                                <Tag
                                                    small
                                                    nativeButtonProps={{
                                                        onClick: () => handleAddPOClick(org.org_id),
                                                        style: {
                                                            backgroundColor: 'var(--white)',
                                                            color: 'var(--blue-france-sun-113-625)',
                                                            cursor: 'pointer',
                                                            border: '1px solid var(--blue-france-sun-113-625)',
                                                            flexShrink: 0
                                                        }
                                                    }}
                                                >
                                                    + Ajouter PO
                                                </Tag>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    )
}

