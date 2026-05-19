import { useState, useMemo } from 'react'
import { Button } from '@codegouvfr/react-dsfr/Button'
import { Input } from '@codegouvfr/react-dsfr/Input'
import { Tag } from '@codegouvfr/react-dsfr/Tag'
import { Checkbox } from '@codegouvfr/react-dsfr/Checkbox'
import type { User } from '@/interfaces/user'
import { ROLE_COLORS, DEFAULT_ROLE_COLOR, ROLE_FILTER_LABELS, ROLE_FILTER_OPTIONS } from './constants'

interface UserSearchAndFilterProps {
    users: User[]
    orgId: string | undefined
    searchTerm: string
    onSearchChange: (term: string) => void
    selectedRoleFilters: string[]
    onRoleFiltersChange: (filters: string[]) => void
}

export function UserSearchAndFilter({
    users,
    orgId,
    searchTerm,
    onSearchChange,
    selectedRoleFilters,
    onRoleFiltersChange
}: UserSearchAndFilterProps) {
    const [isRoleFilterOpen, setIsRoleFilterOpen] = useState(false)

    // Count users for each role
    const roleUserCounts = useMemo(() => {
        if (!orgId) return {}
        
        const counts: Record<string, number> = {
            'Tous': users.length,
            'Product Owner': 0,
            'Corpus Manager': 0,
            'Administrateur': 0
        }

        users.forEach(user => {
            const userRolesForOrg = user.roles?.filter(role => role.org_id === orgId) || []
            const userRoleNames = userRolesForOrg.map(role => role.role_name)

            if (userRoleNames.includes('PRODUCT_OWNER' as any)) {
                counts['Product Owner']++
            }
            if (userRoleNames.includes('CORPUS_MANAGER' as any)) {
                counts['Corpus Manager']++
            }
            if (userRoleNames.includes('ADMIN' as any) || userRoleNames.includes('Admin' as any)) {
                counts['Administrateur']++
            }
        })

        return counts
    }, [users, orgId])

    const getRoleFilterLabel = () => {
        if (selectedRoleFilters.includes('Tous') || selectedRoleFilters.length === 0) {
            return 'Tous'
        }
        return `Roles (${selectedRoleFilters.length})`
    }

    const handleRoleFilterToggle = (role: string) => {
        if (role === 'Tous') {
            onRoleFiltersChange(['Tous'])
        } else {
            const newFilters = selectedRoleFilters.includes('Tous')
                ? [role]
                : selectedRoleFilters.includes(role)
                    ? selectedRoleFilters.filter(r => r !== role)
                    : [...selectedRoleFilters, role]
            
            // If no filters selected, reset to "Tous"
            onRoleFiltersChange(newFilters.length === 0 ? ['Tous'] : newFilters)
        }
    }

    const handleRemoveRoleFilter = (role: string) => {
        const newFilters = selectedRoleFilters.filter(r => r !== role)
        onRoleFiltersChange(newFilters.length === 0 ? ['Tous'] : newFilters)
    }

    
    return (
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            {/* Role Filter */}
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <div style={{ position: 'relative' }}>
                    <Button
                        iconId="fr-icon-arrow-down-s-line"
                        iconPosition="right"
                        priority="secondary"
                        onClick={() => setIsRoleFilterOpen(!isRoleFilterOpen)}
                        nativeButtonProps={{
                            style: { justifyContent: 'space-between' }
                        }}
                    >
                        {getRoleFilterLabel()}
                    </Button>
                    {isRoleFilterOpen && (
                        <>
                            <div
                                style={{
                                    position: 'absolute',
                                    top: '100%',
                                    left: 0,
                                    marginTop: '0.25rem',
                                    backgroundColor: 'white',
                                    border: '1px solid var(--border-default-grey)',
                                    borderRadius: '4px',
                                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                                    zIndex: 1000,
                                    padding: '0.5rem',
                                    width: '300px'
                                }}
                            >
                                <span className="fr-text--md fr-text--mention-grey">Utilisateurs</span>
                                <br />
                                <span className="fr-text--xs fr-text--mention-grey">
                                    Sélection multiple possible
                                </span>
                                {ROLE_FILTER_OPTIONS.map((role) => {
                                    const count = roleUserCounts[role] || 0
                                    return (
                                        <div key={role} style={{ marginBottom: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <Checkbox
                                                options={[
                                                    {
                                                        label: role,
                                                        nativeInputProps: {
                                                            checked: selectedRoleFilters.includes(role),
                                                            onChange: () => handleRoleFilterToggle(role)
                                                        }
                                                    }
                                                ]}
                                            />
                                            <Tag small nativeButtonProps={{ style: { backgroundColor: 'var(--background-action-low-blue-france)' } }}>
                                                {count}
                                            </Tag>
                                        </div>
                                    )
                                })}
                            </div>
                            <div
                                style={{
                                    position: 'fixed',
                                    top: 0,
                                    left: 0,
                                    right: 0,
                                    bottom: 0,
                                    zIndex: 999
                                }}
                                onClick={() => setIsRoleFilterOpen(false)}
                            />
                        </>
                    )}
                </div>
                {/* Selected Role Tags */}
                {selectedRoleFilters.length > 0 && !selectedRoleFilters.includes('Tous') && (
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem', marginLeft: '0.5rem' }}>
                        {selectedRoleFilters.map((role) => {
                            const roleLabel = ROLE_FILTER_LABELS[role] || role
                            return (
                                <Tag
                                    key={role}
                                    small
                                    dismissible
                                    nativeButtonProps={{
                                        onClick: () => handleRemoveRoleFilter(role),
                                        style: {
                                            backgroundColor: ROLE_COLORS[role] || DEFAULT_ROLE_COLOR,
                                            color: 'var(--grey-113-625)'
                                        }
                                    }}
                                >
                                    {roleLabel}
                                </Tag>
                            )
                        })}
                    </div>
                )}
            </div>
            {/* Search Bar */}
            <div style={{ flex: '1', maxWidth: '500px' }}>
                <Input
                    label=""
                    iconId="fr-icon-search-line"
                    nativeInputProps={{
                        type: 'text',
                        value: searchTerm,
                        onChange: (e) => onSearchChange(e.target.value),
                        placeholder: 'Rechercher...'
                    }}
                />
            </div>
        </div>
    )
}

