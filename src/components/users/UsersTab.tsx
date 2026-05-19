import { useEffect, useState, useMemo } from 'react'
import { Alert } from '@codegouvfr/react-dsfr/Alert'
import type { User } from '@/interfaces/user'
import { UserSearchAndFilter } from './UserSearchAndFilter'
import { UsersTable } from './UsersTable'
import { type SortColumn, type SortDirection } from './constants'

interface UsersTabProps {
    users: User[]
    orgId: string | undefined
    searchTerm: string
    onSearchChange: (term: string) => void
    sortColumn: SortColumn | null
    sortDirection: SortDirection
    onSort: (column: SortColumn) => void
    onEditUser: (user: User) => void
    onDeleteUser: (user: User) => void
    isReadOnlyMode: boolean
}

export function UsersTab({ users, orgId, searchTerm, onSearchChange, sortColumn, sortDirection, onSort, onEditUser, onDeleteUser, isReadOnlyMode }: UsersTabProps) {
    const [searchInput, setSearchInput] = useState(searchTerm)
    const [selectedRoleFilters, setSelectedRoleFilters] = useState<string[]>(['Tous'])

    useEffect(() => {
        setSearchInput(searchTerm)
    }, [searchTerm])

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            if (searchInput !== searchTerm) {
                onSearchChange(searchInput)
            }
        }, 300)

        return () => {
            window.clearTimeout(timeoutId)
        }
    }, [searchInput, searchTerm, onSearchChange])

    // Filter users by roles only. Text search is delegated to the backend.
    const filteredUsers = useMemo(() => {
        let filtered = users

        // Filter by roles
        if (selectedRoleFilters.length > 0 && !selectedRoleFilters.includes('Tous')) {
            filtered = filtered.filter(user => {
                if (!orgId) return false
                const userRolesForOrg = user.roles?.filter(role => role.org_id === orgId) || []
                const userRoleNames = userRolesForOrg.map(role => role.role_name)

                // Map filter labels to role names
                const roleFilterMap: Record<string, string> = {
                    'Product Owner': 'PRODUCT_OWNER',
                    'Corpus Manager': 'CORPUS_MANAGER',
                    'Administrateur': 'ADMIN'
                }

                // Check if user has any of the selected roles
                const selectedRoleNames = selectedRoleFilters
                    .map(filter => roleFilterMap[filter])
                    .filter(Boolean)

                // If user has no roles and we're filtering, exclude them unless "Tous" is selected
                if (userRoleNames.length === 0) {
                    return false
                }

                // Check if user has any of the selected roles
                return selectedRoleNames.some(roleName => {
                    if (roleName === 'ADMIN') {
                        // Handle both 'ADMIN' and 'Admin' variations
                        return userRoleNames.includes('ADMIN' as any) || userRoleNames.includes('Admin' as any)
                    }
                    return userRoleNames.includes(roleName as any)
                })
            })
        }

        return filtered
    }, [users, selectedRoleFilters, orgId])

    const isSearching = searchTerm.trim().length > 0

    return (
        <>
            <UserSearchAndFilter
                users={users}
                orgId={orgId}
                searchTerm={searchInput}
                onSearchChange={setSearchInput}
                selectedRoleFilters={selectedRoleFilters}
                onRoleFiltersChange={setSelectedRoleFilters}
            />

            {users.length === 0 ? (
                <Alert
                severity="info"
                title={isSearching ? "Aucun résultat" : "Aucun utilisateur"}
                description={
                    isSearching
                        ? `Aucun utilisateur trouvé pour "${searchTerm}".`
                        : "Cette organisation n'a pas encore d'utilisateurs."
                }
                className="fr-mb-4w"
            />
            ) : (
                <UsersTable
                    users={filteredUsers}
                    orgId={orgId}
                    sortColumn={sortColumn}
                    sortDirection={sortDirection}
                    onSort={onSort}
                    onEditUser={onEditUser}
                    onDeleteUser={onDeleteUser}
                    isReadOnlyMode={isReadOnlyMode}
                />
            )}
        </>
    )
}

