import { useState, useEffect, useMemo } from 'react'
import { Alert } from '@codegouvfr/react-dsfr/Alert'
import { Tag } from '@codegouvfr/react-dsfr/Tag'
import { Button } from '@codegouvfr/react-dsfr/Button'
import { Input } from '@codegouvfr/react-dsfr/Input'
import usersService from '@/services/users-service'
import type { User } from '@/interfaces/user'
import { formatDateOnly } from '@/lib/date-utils'
import { ROLE_COLORS, ROLE_LABELS, DEFAULT_ROLE_COLOR } from './constants'
import { Pagination } from '@/components/Pagination'

type SortColumn = 'email' | 'created_at' | 'role'
type SortDirection = 'asc' | 'desc' | null

// Map UI column names to backend field names
const PERMISSION_SORT_FIELD_MAP: Record<SortColumn, string> = {
    'email': 'user_email',
    'created_at': 'created_at',
    'role': 'role'
}

interface PermissionsTabProps {
    orgId: string | undefined
    onEditUser: (user: User) => void
    onDeleteUser: (user: User) => void
    isReadOnlyMode: boolean
    refreshTrigger?: number
}

export function PermissionsTab({ orgId, onEditUser, onDeleteUser, isReadOnlyMode, refreshTrigger }: PermissionsTabProps) {
    const [adminUsers, setAdminUsers] = useState<User[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<Error | null>(null)
    const [searchTerm, setSearchTerm] = useState('')
    const [sortColumn, setSortColumn] = useState<SortColumn | null>(null)
    const [sortDirection, setSortDirection] = useState<SortDirection>(null)
    const [currentPage, setCurrentPage] = useState(1)
    const pageSize = 25

    const fetchAdminUsers = async () => {
        if (!orgId) {
            setLoading(false)
            return
        }

        setLoading(true)
        setError(null)
        try {
            const sortBy = sortColumn ? PERMISSION_SORT_FIELD_MAP[sortColumn] : undefined
            const sortOrder = sortDirection ?? undefined
            const result = await usersService.getAdminUsers({ org_id: orgId, sort_by: sortBy, sort_order: sortOrder })
            setAdminUsers(result.users)
        } catch (error) {
            console.error('Failed to fetch admin users:', error)
            setError(error instanceof Error ? error : new Error(String(error)))
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchAdminUsers()
    }, [orgId, refreshTrigger, sortColumn, sortDirection])

    // Filter users (sorting is now handled by the backend)
    const filteredAndSortedUsers = useMemo(() => {
        let filtered = adminUsers

        // Filter by search term (email)
        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase().trim()
            filtered = filtered.filter(user =>
                user.user_email.toLowerCase().includes(searchLower)
            )
        }

        return filtered
    }, [adminUsers, searchTerm])

    // Paginate filtered and sorted users
    const paginatedUsers = useMemo(() => {
        const startIndex = (currentPage - 1) * pageSize
        const endIndex = startIndex + pageSize
        return filteredAndSortedUsers.slice(startIndex, endIndex)
    }, [filteredAndSortedUsers, currentPage, pageSize])

    // Reset to page 1 when search term changes
    useEffect(() => {
        setCurrentPage(1)
    }, [searchTerm])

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

    if (loading) {
        return <p>Chargement...</p>
    }

    if (error) {
        return (
            <Alert
                severity="error"
                title="Erreur"
                description={`Erreur lors du chargement des données: ${error.message}`}
                className="fr-mb-4w"
            />
        )
    }

    return (
        <>
            {adminUsers.length != 0 &&
                <>
                    <div style={{ marginBottom: '1.5rem', width: '500px', float: 'right' }}>
                        <Input
                            label=""
                            iconId="fr-icon-search-line"
                            nativeInputProps={{
                                type: 'text',
                                value: searchTerm,
                                onChange: (e) => setSearchTerm(e.target.value),
                                placeholder: 'Rechercher...'
                            }}
                        />
                    </div>
                </>
            }

            {adminUsers.length === 0 ? (
                <Alert
                    severity="info"
                    title="Aucun utilisateur avec permissions"
                    description="Aucun utilisateur avec des permissions d'accès n'a été trouvé pour cette organisation."
                    className="fr-mb-4w"
                />
            ) : filteredAndSortedUsers.length === 0 ? (
                <Alert
                    severity="info"
                    title="Aucun résultat"
                    description="Aucun utilisateur ne correspond à votre recherche."
                    className="fr-mb-4w"
                />
            ) : (
                <div className="fr-table">
                    <table className="fr-table__content" style={{ width: '100%' }}>
                        <thead>
                            <tr>
                                <th
                                    className="fr-cell--sort"
                                    style={{
                                        verticalAlign: 'middle'
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%' }}>
                                        <span>Adresse email</span>
                                        <button
                                            className="fr-btn fr-btn--sort"
                                            onClick={() => handleSort('email')}
                                            aria-label="Trier par Adresse email"
                                            style={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                flexShrink: 0
                                            }}
                                        >
                                            {sortColumn === 'email' && sortDirection && (
                                                <span className={`fr-icon fr-icon-${sortDirection === 'asc' ? 'sort-asc' : 'sort-desc'}`} aria-hidden="true" />
                                            )}
                                            {sortColumn !== 'email' && (
                                                <span className="fr-icon fr-icon-sort-asc" aria-hidden="true" style={{ opacity: 0.3 }} />
                                            )}
                                        </button>
                                    </div>
                                </th>
                                <th
                                    className="fr-cell--sort"
                                    style={{
                                        verticalAlign: 'middle'
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%' }}>
                                        <span>Date de création</span>
                                        <button
                                            className="fr-btn fr-btn--sort"
                                            onClick={() => handleSort('created_at')}
                                            aria-label="Trier par Date de création"
                                            style={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                flexShrink: 0
                                            }}
                                        >
                                            {sortColumn === 'created_at' && sortDirection && (
                                                <span className={`fr-icon fr-icon-${sortDirection === 'asc' ? 'sort-asc' : 'sort-desc'}`} aria-hidden="true" />
                                            )}
                                            {sortColumn !== 'created_at' && (
                                                <span className="fr-icon fr-icon-sort-asc" aria-hidden="true" style={{ opacity: 0.3 }} />
                                            )}
                                        </button>
                                    </div>
                                </th>
                                <th
                                    className="fr-cell--sort"
                                    style={{
                                        verticalAlign: 'middle'
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%' }}>
                                        <span>Role</span>
                                        <button
                                            className="fr-btn fr-btn--sort"
                                            onClick={() => handleSort('role')}
                                            aria-label="Trier par Role"
                                            style={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                flexShrink: 0
                                            }}
                                        >
                                            {sortColumn === 'role' && sortDirection && (
                                                <span className={`fr-icon fr-icon-${sortDirection === 'asc' ? 'sort-asc' : 'sort-desc'}`} aria-hidden="true" />
                                            )}
                                            {sortColumn !== 'role' && (
                                                <span className="fr-icon fr-icon-sort-asc" aria-hidden="true" style={{ opacity: 0.3 }} />
                                            )}
                                        </button>
                                    </div>
                                </th>
                                {!isReadOnlyMode && (
                                    <th style={{ verticalAlign: 'middle', width: '100px' }}>Actions</th>
                                )}
                            </tr>
                        </thead>
                        <tbody>
                            {paginatedUsers.map((user) => {
                                // Get all roles for this organization (Admin, PRODUCT_OWNER, CORPUS_MANAGER)
                                const userRoles = user.roles?.filter(role => role.org_id === orgId) || []

                                // Create role tags
                                const roleTags = userRoles
                                    .filter(role => {
                                        const roleName = role.role_name
                                        // Include Admin, PRODUCT_OWNER, and CORPUS_MANAGER
                                        return roleName === 'Admin' ||
                                            roleName === 'PRODUCT_OWNER' || roleName === 'CORPUS_MANAGER'
                                    })
                                    .map((role, index) => {
                                        const roleName = role.role_name
                                        // Normalize role name for lookup
                                        const normalizedRoleName = roleName === 'Admin'
                                            ? 'Admin'
                                            : roleName
                                        const label = ROLE_LABELS[normalizedRoleName] || normalizedRoleName
                                        const color = ROLE_COLORS[normalizedRoleName] || ROLE_COLORS[roleName] || DEFAULT_ROLE_COLOR

                                        return (
                                            <Tag
                                                key={`${role.role_id}-${index}`}
                                                small
                                                nativeButtonProps={{
                                                    style: {
                                                        backgroundColor: color,
                                                        color: 'var(--grey-113-625)'
                                                    }
                                                }}
                                            >
                                                {label}
                                            </Tag>
                                        )
                                    })

                                // Check if user can be deleted (registration_method must include "email")
                                const canDelete = user.registration_method?.toLowerCase().includes('email') ?? false

                                return (
                                    <tr key={user.user_id}>
                                        <td>{user.user_email}</td>
                                        <td>{formatDateOnly(user.created_at) || 'Date inconnue'}</td>
                                        <td>
                                            {roleTags.length > 0 ? (
                                                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                                    {roleTags}
                                                </div>
                                            ) : (
                                                '-'
                                            )}
                                        </td>
                                        {!isReadOnlyMode && (
                                            <td>
                                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                                    <Button
                                                        iconId="fr-icon-edit-line"
                                                        priority="tertiary no outline"
                                                        size="small"
                                                        onClick={() => onEditUser(user)}
                                                        title="Modifier"
                                                    />
                                                    <Button
                                                        iconId="fr-icon-delete-line"
                                                        priority="tertiary no outline"
                                                        size="small"
                                                        onClick={() => onDeleteUser(user)}
                                                        disabled={!canDelete}
                                                        title={canDelete ? "Supprimer" : "Impossible de supprimer cet utilisateur (méthode d'inscription non-email)"}
                                                    />
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            )}
            {filteredAndSortedUsers.length > 0 && (
                <Pagination
                    currentPage={currentPage}
                    totalItems={filteredAndSortedUsers.length}
                    pageSize={pageSize}
                    onPageChange={setCurrentPage}
                />
            )}
        </>
    )
}

