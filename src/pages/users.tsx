import { useState, useEffect, useMemo } from 'react'
import { useParams, Link, useLocation } from 'react-router-dom'
import { Button } from '@codegouvfr/react-dsfr/Button'
import { Alert } from '@codegouvfr/react-dsfr/Alert'
import { Tabs } from '@codegouvfr/react-dsfr/Tabs'
import { createModal } from '@codegouvfr/react-dsfr/Modal'
import { useAuth } from '@/contexts/AuthContext'
import usersService from '@/services/users-service'
import organizationsService from '@/services/organizations-service'
import type { User } from '@/interfaces/user'
import { DomainsTab } from '@/components/users/DomainsTab'
import { UsersTab } from '@/components/users/UsersTab'
import { PermissionsTab } from '@/components/users/PermissionsTab'
import { type SortColumn as UserSortColumn, type SortDirection as UserSortDirection } from '@/components/users/constants'
import { UserModal } from '@/components/users/UserModal'
import { DeleteUserModal } from '@/components/users/DeleteUserModal'
import { DomainModal } from '@/components/users/DomainModal'
import { AddPermissionModal } from '@/components/users/AddPermissionModal'
import { Pagination } from '@/components/Pagination'
import domainsService from '@/services/domains-service'
import { buildRoleAssignmentEmail, buildRoleRemovalEmail, isNotifiableRole } from '@/lib/email-templates'

type TabId = 'domains' | 'users' | 'permissions'

export function Users() {
    const { orgId } = useParams<{ orgId: string }>()
    const { currentUser } = useAuth()
    const location = useLocation()
    const [users, setUsers] = useState<User[]>([])
    const [organizationName, setOrganizationName] = useState<string | null>(
        (location.state as { organizationName?: string })?.organizationName || null
    )
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<Error | null>(null)
    const [editingUser, setEditingUser] = useState<User | null>(null)
    const [userToDelete, setUserToDelete] = useState<User | null>(null)
    const [toastMessage, setToastMessage] = useState<{ message: string; severity: 'success' | 'error' } | null>(null)
    const [activeTab, setActiveTab] = useState<TabId>('users')
    const [domainsRefreshTrigger, setDomainsRefreshTrigger] = useState(0)
    const [currentPage, setCurrentPage] = useState(1)
    const [totalUsers, setTotalUsers] = useState(0)
    const [userSortColumn, setUserSortColumn] = useState<UserSortColumn | null>(null)
    const [userSortDirection, setUserSortDirection] = useState<UserSortDirection>(null)
    const [userSearchTerm, setUserSearchTerm] = useState('')
    const [isExportingUsers, setIsExportingUsers] = useState(false)
    const pageSize = 25

    // Map UI column names to backend field names
    const USER_SORT_FIELD_MAP: Record<UserSortColumn, string> = {
        'email': 'user_email',
        'type_ajout': 'registration_method',
        'impact_co2': 'total_gwp',
        'created_at': 'created_at',
        'last_activity': 'last_login'
    }

    // Form state
    const [userEmail, setUserEmail] = useState('')
    const [emailInput, setEmailInput] = useState('')
    const [emailsToAdd, setEmailsToAdd] = useState<string[]>([])
    // Track roles for each email: { email: ['PRODUCT_OWNER', 'CORPUS_MANAGER'] }
    const [userRoles, setUserRoles] = useState<Record<string, string[]>>({})
    // Track roles for the user being edited
    const [editingUserRoles, setEditingUserRoles] = useState<string[]>([])

    // Check if user is PRODUCT_OWNER of the current organization (has full access) or CORPUS_MANAGER (read-only)
    const hasProductOwnerRole = useMemo(() => {
        if (!currentUser?.roles || !orgId) return false
        return currentUser.roles.some(role =>
            role.role_name === 'PRODUCT_OWNER' && role.org_id === orgId
        )
    }, [currentUser, orgId])

    // const hasAdminRole = useMemo(() => {
    //     if (!currentUser?.roles) return false
    //     return currentUser.roles.some(role => {
    //         const roleName = String(role.role_name)
    //         return roleName === 'Admin' || roleName === 'ADMIN'
    //     })
    // }, [currentUser])

    const canExportUsers = hasProductOwnerRole

    const isReadOnlyMode = !hasProductOwnerRole

    const modal = useMemo(() => createModal({
        isOpenedByDefault: false,
        id: 'user-modal'
    }), [])

    const deleteModal = useMemo(() => createModal({
        isOpenedByDefault: false,
        id: 'delete-user-modal'
    }), [])

    // Domain state
    const [domainName, setDomainName] = useState('')
    const domainModal = useMemo(() => createModal({
        isOpenedByDefault: false,
        id: 'domain-modal'
    }), [])

    // Permission modal
    const permissionModal = useMemo(() => createModal({
        isOpenedByDefault: false,
        id: 'add-permission-modal'
    }), [])
    const [permissionsRefreshTrigger, setPermissionsRefreshTrigger] = useState(0)

    const fetchUsers = async () => {
        if (!orgId) return

        const isInitialLoad = loading && users.length === 0
        if (isInitialLoad) {
            setLoading(true)
        }
        setError(null)
        try {
            const skip = (currentPage - 1) * pageSize
            const sortBy = userSortColumn ? USER_SORT_FIELD_MAP[userSortColumn] : undefined
            const sortOrder = userSortDirection ?? undefined
            const usersResult = await usersService.getUsers({
                skip,
                limit: pageSize,
                org_id: orgId,
                search: userSearchTerm,
                sort_by: sortBy,
                sort_order: sortOrder
            })

            setUsers(usersResult.users)
            setTotalUsers(usersResult.total)

            // Only fetch organization name if not passed from navigation state
            if (!organizationName) {
                try {
                    const currentOrganization = await organizationsService.getById(orgId)
                    setOrganizationName(currentOrganization.organization_name)
                } catch (error) {
                    console.error('Failed to fetch organization:', error)
                    // Continue without organization name
                }
            }
        } catch (error) {
            console.error('Failed to fetch users:', error)
            setError(error instanceof Error ? error : new Error(String(error)))
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchUsers()
    }, [orgId, currentPage, userSortColumn, userSortDirection, userSearchTerm])

    const handleUserSearchChange = (search: string) => {
        setCurrentPage(1)
        setUserSearchTerm(search)
    }

    const showToast = (message: string, severity: 'success' | 'error' = 'error') => {
        setToastMessage({ message, severity })
        setTimeout(() => {
            setToastMessage(null)
        }, 5000)
    }

    const handleAddDomain = () => {
        setDomainName('')
        domainModal.open()
    }

    const handleDomainSubmit = async () => {
        if (!orgId) return

        let trimmedDomain = domainName.trim()
        if (!trimmedDomain) {
            showToast('Veuillez saisir un nom de domaine')
            return
        }

        // Remove "@" if present at the beginning
        if (trimmedDomain.startsWith('@')) {
            trimmedDomain = trimmedDomain.substring(1)
        }

        // Basic domain validation (without @)
        const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/
        if (!domainRegex.test(trimmedDomain)) {
            showToast('Veuillez saisir un nom de domaine valide (ex: exemple.gouv.fr ou @exemple.gouv.fr)')
            return
        }

        try {
            await domainsService.createDomain({
                domain_name: trimmedDomain,
                org_id: orgId
            })
            showToast('Nom de domaine ajouté avec succès', 'success')
            setDomainName('')
            domainModal.close()
            // Trigger refresh in DomainsTab
            setDomainsRefreshTrigger(prev => prev + 1)
        } catch (error) {
            console.error('Failed to create domain:', error)
            const errorMessage = error instanceof Error ? error.message : String(error)
            showToast(`Erreur: ${errorMessage}`, 'error')
        }
    }

    const handleDomainCancel = () => {
        setDomainName('')
        domainModal.close()
    }

    const handleAddUser = () => {
        setEditingUser(null)
        setUserEmail('')
        setEmailInput('')
        setEmailsToAdd([])
        setUserRoles({})
        modal.open()
    }

    const handleAddPermission = () => {
        permissionModal.open()
    }

    const handlePermissionSubmit = async (email: string, roles: string[]) => {
        if (!orgId) return

        try {
            await usersService.addUserRoleByEmail({
                user_email: email.trim().toLowerCase(),
                org_id: orgId,
                role_names: roles
            })
            showToast('Permission ajoutée avec succès', 'success')
            permissionModal.close()
            // Refresh both permissions tab and users list
            setPermissionsRefreshTrigger(prev => prev + 1)
            await fetchUsers()

            const notifiableRoles = roles.filter(isNotifiableRole)
            if (notifiableRoles.length > 0) {
                try {
                    const targetUser = await usersService.findAdminUserByEmail(email.trim().toLowerCase(), orgId)
                    if (targetUser) {
                        const orgName = organizationName || orgId
                        await Promise.allSettled(
                            notifiableRoles.map(role => {
                                const { subject, body } = buildRoleAssignmentEmail(role, orgName)
                                return usersService.sendEmail(targetUser.user_id, { subject, body })
                            })
                        )
                    }
                } catch (emailError) {
                    console.warn('[Users] Failed to send role assignment email:', emailError)
                }
            }
        } catch (error) {
            console.error('Failed to add permission:', error)
            const errorMessage = error instanceof Error ? error.message : String(error)
            showToast(`Erreur: ${errorMessage}`, 'error')
            throw error // Re-throw so the modal knows it failed
        }
    }

    const handlePermissionCancel = () => {
        permissionModal.close()
    }

    const handleEditUser = (user: User) => {
        setEditingUser(user)
        setUserEmail(user.user_email)
        // Initialize roles for the selected organization
        if (orgId) {
            const userRolesForOrg = user.roles?.filter(role => role.org_id === orgId).map(role => role.role_name) || []
            setEditingUserRoles(userRolesForOrg)
        } else {
            setEditingUserRoles([])
        }
        modal.open()
    }

    const handleDeleteClick = (user: User) => {
        setUserToDelete(user)
        deleteModal.open()
    }

    const confirmDelete = async () => {
        if (!userToDelete) return

        // Check if user can be deleted (registration_method must include "email")
        const canDelete = userToDelete.registration_method?.toLowerCase().includes('email') ?? false
        if (!canDelete) {
            showToast('Impossible de supprimer cet utilisateur. Seuls les utilisateurs inscrits par email peuvent être supprimés.', 'error')
            deleteModal.close()
            setUserToDelete(null)
            return
        }

        try {
            await usersService.deleteUser(userToDelete.user_id)
            showToast('Utilisateur supprimé avec succès', 'success')
            // If current page becomes empty after deletion, go to previous page
            if (users.length === 1 && currentPage > 1) {
                setCurrentPage(currentPage - 1)
            } else {
                await fetchUsers()
            }
            setUserToDelete(null)
            deleteModal.close()
        } catch (error) {
            console.error('Failed to delete user:', error)
            const errorMessage = error instanceof Error ? error.message : String(error)
            showToast(`Erreur: ${errorMessage}`, 'error')
        }
    }

    const handleSubmit = async () => {
        if (!orgId) return

        // Edit mode: single user update (only roles)
        if (editingUser) {
            try {
                const originalRoles = editingUser.roles
                    ?.filter(role => role.org_id === orgId)
                    .map(role => String(role.role_name)) || []

                await usersService.updateUserRoles(editingUser.user_id, {
                    org_id: orgId,
                    role_names: editingUserRoles
                })

                const addedRoles = editingUserRoles.filter(role => isNotifiableRole(role) && !originalRoles.includes(role))
                const removedRoles = originalRoles.filter(role => isNotifiableRole(role) && !editingUserRoles.includes(role))

                if (addedRoles.length > 0 || removedRoles.length > 0) {
                    const orgName = organizationName || orgId
                    await Promise.allSettled([
                        ...addedRoles.map(role => {
                            const { subject, body } = buildRoleAssignmentEmail(role, orgName)
                            return usersService.sendEmail(editingUser.user_id, { subject, body })
                        }),
                        ...removedRoles.map(role => {
                            const { subject, body } = buildRoleRemovalEmail(role, orgName)
                            return usersService.sendEmail(editingUser.user_id, { subject, body })
                        })
                    ])
                }

                showToast('Utilisateur modifié avec succès', 'success')
                await fetchUsers()
                setUserEmail('')
                setEditingUser(null)
                setEditingUserRoles([])
                modal.close()
            } catch (error) {
                console.error('Failed to update user roles:', error)
                const errorMessage = error instanceof Error ? error.message : String(error)
                showToast(`Erreur: ${errorMessage}`, 'error')
            }
            return
        }

        // Create mode: multiple users
        if (emailsToAdd.length === 0) {
            showToast('Veuillez ajouter au moins une adresse email')
            return
        }

        try {
            let successCount = 0
            let errorCount = 0
            const errors: string[] = []

            // Create users sequentially to avoid overwhelming the API
            for (const email of emailsToAdd) {
                try {
                    // Extract username from email (part before @)
                    const usernameFromEmail = email.split('@')[0]
                    // Get roles for this email
                    const roles = userRoles[email] || []
                    const createdUser = await usersService.createUser({
                        username: usernameFromEmail,
                        user_email: email,
                        org_id: orgId,
                        role_names: roles
                    })

                    const notifiableRoles = roles.filter(isNotifiableRole)
                    if (notifiableRoles.length > 0) {
                        const orgName = organizationName || orgId
                        await Promise.allSettled(
                            notifiableRoles.map(role => {
                                const { subject, body } = buildRoleAssignmentEmail(role, orgName)
                                return usersService.sendEmail(createdUser.user_id, { subject, body })
                            })
                        )
                    }

                    successCount++
                } catch (error) {
                    errorCount++
                    const errorMessage = error instanceof Error ? error.message : String(error)
                    errors.push(`${email}: ${errorMessage}`)
                }
            }

            if (successCount > 0) {
                showToast(
                    `${successCount} utilisateur(s) créé(s) avec succès${errorCount > 0 ? `, ${errorCount} erreur(s)` : ''}`,
                    errorCount > 0 ? 'error' : 'success'
                )
            } else {
                showToast(`Erreur lors de la création: ${errors.join('; ')}`, 'error')
            }

            // Reset to first page after creating users
            setCurrentPage(1)
            await fetchUsers()
            setEmailInput('')
            setEmailsToAdd([])
            setUserRoles({})
            modal.close()
        } catch (error) {
            console.error('Failed to create users:', error)
            const errorMessage = error instanceof Error ? error.message : String(error)
            showToast(`Erreur: ${errorMessage}`, 'error')
        }
    }

    const handleCancel = () => {
        setUserEmail('')
        setEmailInput('')
        setEmailsToAdd([])
        setUserRoles({})
        setEditingUser(null)
        setEditingUserRoles([])
        modal.close()
    }

    const handleAddEmail = () => {
        const trimmedEmail = emailInput.trim().toLowerCase()
        if (!trimmedEmail) {
            showToast('Veuillez saisir une adresse email valide')
            return
        }

        // Basic email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailRegex.test(trimmedEmail)) {
            showToast('Veuillez saisir une adresse email valide')
            return
        }

        // Check if email already in list
        if (emailsToAdd.includes(trimmedEmail)) {
            showToast('Cette adresse email est déjà dans la liste')
            return
        }

        setEmailsToAdd([...emailsToAdd, trimmedEmail])
        // Initialize roles for this email
        setUserRoles(prev => ({ ...prev, [trimmedEmail]: [] }))
        setEmailInput('')
    }

    const handleRemoveEmail = (emailToRemove: string) => {
        setEmailsToAdd(emailsToAdd.filter(email => email !== emailToRemove))
        // Remove roles for this email
        setUserRoles(prev => {
            const newRoles = { ...prev }
            delete newRoles[emailToRemove]
            return newRoles
        })
    }

    const handleRoleToggle = (email: string, role: string) => {
        setUserRoles(prev => {
            const currentRoles = prev[email] || []
            const isSelected = currentRoles.includes(role)
            return {
                ...prev,
                [email]: isSelected
                    ? currentRoles.filter(r => r !== role)
                    : [...currentRoles, role]
            }
        })
    }

    const handleEmailInputKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault()
            handleAddEmail()
        }
    }

    const handleUserSort = (column: UserSortColumn) => {
        if (userSortColumn === column) {
            if (userSortDirection === 'asc') {
                setUserSortDirection('desc')
            } else if (userSortDirection === 'desc') {
                setUserSortDirection(null)
                setUserSortColumn(null)
            } else {
                setUserSortDirection('asc')
            }
        } else {
            setUserSortColumn(column)
            setUserSortDirection('asc')
        }
    }

    const handleEditingUserRoleToggle = (role: string) => {
        const isSelected = editingUserRoles.includes(role)
        setEditingUserRoles(prev =>
            isSelected
                ? prev.filter(r => r !== role)
                : [...prev, role]
        )
    }

    const handleExportUsers = async () => {
        if (!orgId || isExportingUsers) return

        setIsExportingUsers(true)
        try {
            const { blob, filename } = await usersService.exportUsers(orgId)
            const url = window.URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = filename
            document.body.appendChild(link)
            link.click()
            link.remove()
            window.URL.revokeObjectURL(url)

            showToast('Export Excel généré avec succès', 'success')
        } catch (error) {
            console.error('Failed to export users:', error)
            const errorMessage = error instanceof Error ? error.message : String(error)
            showToast(`Erreur export: ${errorMessage}`, 'error')
        } finally {
            setIsExportingUsers(false)
        }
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

            <UserModal
                modal={modal}
                editingUser={editingUser}
                userEmail={userEmail}
                emailInput={emailInput}
                emailsToAdd={emailsToAdd}
                userRoles={userRoles}
                editingUserRoles={editingUserRoles}
                onEmailInputChange={setEmailInput}
                onEmailInputKeyPress={handleEmailInputKeyPress}
                onAddEmail={handleAddEmail}
                onRemoveEmail={handleRemoveEmail}
                onRoleToggle={handleRoleToggle}
                onEditingUserRoleToggle={handleEditingUserRoleToggle}
                onSubmit={handleSubmit}
                onCancel={handleCancel}
            />

            <DeleteUserModal
                modal={deleteModal}
                user={userToDelete}
                onConfirm={confirmDelete}
                onCancel={() => {
                    setUserToDelete(null)
                    deleteModal.close()
                }}
            />

            <DomainModal
                modal={domainModal}
                domainName={domainName}
                onDomainNameChange={setDomainName}
                onSubmit={handleDomainSubmit}
                onCancel={handleDomainCancel}
            />

            <AddPermissionModal
                modal={permissionModal}
                onSubmit={handlePermissionSubmit}
                onCancel={handlePermissionCancel}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 className="fr-h3 gradient-title" style={{ margin: 0 }}>
                    Gestion des utilisateurs
                </h3>
                {activeTab === 'users' && !isReadOnlyMode && (
                    <Button
                        iconId="fr-icon-add-line"
                        priority="secondary"
                        onClick={handleAddUser}
                    >
                        Ajouter un utilisateur
                    </Button>
                )}
                {activeTab === 'permissions' && !isReadOnlyMode && (
                    <Button
                        iconId="fr-icon-add-line"
                        priority="secondary"
                        onClick={handleAddPermission}
                    >
                        Ajouter une permission d'accès
                    </Button>
                )}
                {activeTab === 'domains' && !isReadOnlyMode && (
                    <Button
                        iconId="fr-icon-add-line"
                        priority="secondary"
                        onClick={handleAddDomain}
                    >
                        Ajouter un nom de domaine
                    </Button>
                )}
            </div>
            <nav role="navigation" className="fr-breadcrumb" aria-label="Breadcrumb">
                <ol className="fr-breadcrumb__list">
                    <li>
                        <Link className="fr-breadcrumb__link" to="/users">Organisations</Link>
                    </li>
                    <li>
                        <span className="fr-breadcrumb__link" aria-current="page">{organizationName || 'Organisation'}</span>
                    </li>
                </ol>
            </nav>

            {loading && users.length === 0 && <p>Chargement...</p>}
            {error && (
                <Alert
                    severity="error"
                    title="Erreur"
                    description={`Erreur lors du chargement des données: ${error.message}`}
                    className="fr-mb-4w"
                />
            )}

            {!error && (!loading || users.length > 0 || totalUsers === 0) && (
                <>
                    <div style={{ position: 'relative' }}>
                        {canExportUsers && (
                            <div style={{
                                position: 'absolute',
                                top: '-1.5rem',
                                right: 0,
                                height: '3rem',
                                display: 'flex',
                                alignItems: 'center',
                                zIndex: 10
                            }}>
                                <Button
                                    iconId="fr-icon-download-line"
                                    priority="secondary"
                                    onClick={handleExportUsers}
                                    disabled={isExportingUsers || loading}
                                >
                                    {isExportingUsers ? 'Export en cours...' : 'Exporter la liste des utilisateurs'}
                                </Button>
                            </div>
                        )}
                        <div className="tabs-no-border">
                        <Tabs
                            tabs={[
                                {
                                    tabId: 'domains',
                                    label: 'Noms de domaines liés'
                                },
                                {
                                    tabId: 'users',
                                    label: 'Utilisateurs'
                                },
                                {
                                    tabId: 'permissions',
                                    label: 'Permissions d\'accès'
                                }
                            ]}
                            selectedTabId={activeTab}
                            onTabChange={(tabId) => {
                                setActiveTab(tabId as TabId)
                            }}
                        >
                            {activeTab === 'domains' && <DomainsTab orgId={orgId} refreshTrigger={domainsRefreshTrigger} />}

                            {activeTab === 'users' && (
                                <>
                                    <UsersTab
                                        users={users}
                                        orgId={orgId}
                                        searchTerm={userSearchTerm}
                                        onSearchChange={handleUserSearchChange}
                                        sortColumn={userSortColumn}
                                        sortDirection={userSortDirection}
                                        onSort={handleUserSort}
                                        onEditUser={handleEditUser}
                                        onDeleteUser={handleDeleteClick}
                                        isReadOnlyMode={isReadOnlyMode}
                                    />
                                    {totalUsers > 0 && (
                                        <Pagination
                                            currentPage={currentPage}
                                            totalItems={totalUsers}
                                            pageSize={pageSize}
                                            onPageChange={setCurrentPage}
                                        />
                                    )}
                                </>
                            )}

                            {activeTab === 'permissions' && (
                                <PermissionsTab
                                    orgId={orgId}
                                    onEditUser={handleEditUser}
                                    onDeleteUser={handleDeleteClick}
                                    isReadOnlyMode={isReadOnlyMode}
                                    refreshTrigger={permissionsRefreshTrigger}
                                />
                            )}
                        </Tabs>
                        </div>
                    </div>
                </>
            )}
        </div>
    )
}

