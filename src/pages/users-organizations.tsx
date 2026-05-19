import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert } from '@codegouvfr/react-dsfr/Alert'
import { Card } from '@codegouvfr/react-dsfr/Card'
import { Tooltip } from '@codegouvfr/react-dsfr/Tooltip'
import { Tag } from '@codegouvfr/react-dsfr/Tag'
import { useAuth } from '@/contexts/AuthContext'
import organizationsService from '@/services/organizations-service'
import type { Organization } from '@/interfaces/organization'
import { sortOrganizationsByDisplayOrder } from '@/lib/organization-order'

export function UsersOrganizations() {
    const navigate = useNavigate()
    const { currentUser } = useAuth()
    const [organizations, setOrganizations] = useState<Organization[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<Error | null>(null)

    // Get organization IDs where user is PRODUCT_OWNER
    const productOwnerOrgIds = useMemo(() => {
        if (!currentUser?.roles) return new Set<string>()
        return new Set(
            currentUser.roles
                .filter(role => role.role_name === 'PRODUCT_OWNER')
                .map(role => role.org_id)
        )
    }, [currentUser])

    const fetchData = async () => {
        setLoading(true)
        setError(null)
        try {
            const orgsData = await organizationsService.getAll()
            setOrganizations(sortOrganizationsByDisplayOrder(orgsData))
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

    return (
        <div className="fr-container">
            <h2 className="fr-h3 gradient-title">Gestion des utilisateurs</h2>
            <p className="fr-text--sm fr-mb-4w fr-text--mention-grey">
                Gérez l’ensemble des utilisateurs par organisation
            </p>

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
                <div className="fr-grid-row fr-grid-row--gutters">
                    {organizations.map((org) => {
                        const userCount = org.user_count ?? 0
                        const isProductOwner = productOwnerOrgIds.has(org.org_id)

                        return (
                            <div
                                key={org.org_id}
                                className="fr-col-12 fr-col-md-6 fr-col-lg-3 corpus-card-clickable"
                                style={{ cursor: 'pointer', display: 'flex', height: '100%' }}
                                onClick={() => navigate(`/users/${org.org_id}`, { state: { organizationName: org.organization_name } })}
                            >
                                <Card
                                    border={false}
                                    style={{ display: 'flex', flexDirection: 'column', flex: 1, width: '100%', alignItems: 'center', textAlign: 'center' }}
                                    title={
                                        <></>
                                    }
                                    desc={
                                        <>
                                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                                                {isProductOwner ? (
                                                    <Tag small iconId="fr-icon-leaf-fill" nativeButtonProps={{ style: { backgroundColor: 'var(--green-tilleul-verveine-975-75-hover)', color: 'var(--grey-113-625)' } }}>Admin</Tag>
                                                ) : (
                                                    <Tag small iconId="fr-icon-eye-line" nativeButtonProps={{ style: { backgroundColor: 'var(--green-archipel-975-75-hover)', color: 'var(--grey-113-625)' } }}>Lecture seule</Tag>
                                                )}
                                                <Tooltip kind="hover" title={org.organization_name}>
                                                    <span style={{ color: 'var(--blue-france-sun-113-625)' }} className="fr-text--lg fr-text--bold">
                                                        {org.organization_name}
                                                    </span>
                                                </Tooltip>
                                            </div>
                                            <span className="fr-text--sm fr-mb-2w" style={{ display: 'block' }}>
                                                <strong>{userCount}</strong> utilisateur{userCount > 1 ? 's' : ''}
                                            </span>
                                        </>
                                    }
                                />
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}

