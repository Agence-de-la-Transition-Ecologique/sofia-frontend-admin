import { useRef, useEffect, useState } from 'react'
import { Button } from '@codegouvfr/react-dsfr/Button'
import { Tag } from '@codegouvfr/react-dsfr/Tag'
import { Badge } from '@codegouvfr/react-dsfr/Badge'
import { Tooltip } from '@codegouvfr/react-dsfr/Tooltip'
import type { User } from '@/interfaces/user'
import { formatDateOnly } from '@/lib/date-utils'
import { ROLE_COLORS, DEFAULT_ROLE_COLOR, ROLE_LABELS, type SortColumn, type SortDirection } from './constants'

interface UsersTableProps {
    users: User[]
    orgId: string | undefined
    sortColumn: SortColumn | null
    sortDirection: SortDirection
    onSort: (column: SortColumn) => void
    onEditUser: (user: User) => void
    onDeleteUser: (user: User) => void
    isReadOnlyMode: boolean
}

export function UsersTable({
    users,
    orgId,
    sortColumn,
    sortDirection,
    onSort,
    onEditUser,
    onDeleteUser,
    isReadOnlyMode
}: UsersTableProps) {
    const tableContainerRef = useRef<HTMLDivElement>(null)
    const fixedScrollbarRef = useRef<HTMLDivElement>(null)
    const [showLeftShadow, setShowLeftShadow] = useState(false)
    const [showRightShadow, setShowRightShadow] = useState(false)

    // Sync scrollbar positions between table and fixed scrollbar
    useEffect(() => {
        const tableContainer = tableContainerRef.current
        const fixedScrollbar = fixedScrollbarRef.current

        if (!tableContainer || !fixedScrollbar) return

        // Update fixed scrollbar width and position to match table container
        const updateScrollbar = () => {
            const scrollbarContent = fixedScrollbar.querySelector('div') as HTMLDivElement
            if (scrollbarContent) {
                scrollbarContent.style.width = `${tableContainer.scrollWidth}px`
            }
            // Match the table container's width
            const tableRect = tableContainer.getBoundingClientRect()
            fixedScrollbar.style.width = `${tableRect.width}px`
            // Center it like the container
            const container = tableContainer.closest('.fr-container')
            if (container) {
                const containerRect = container.getBoundingClientRect()
                fixedScrollbar.style.left = `${containerRect.left}px`
            }
        }

        const updateShadowVisibility = () => {
            const scrollLeft = tableContainer.scrollLeft
            const scrollWidth = tableContainer.scrollWidth
            const clientWidth = tableContainer.clientWidth

            // Show left shadow if scrolled right
            setShowLeftShadow(scrollLeft > 0)
            // Show right shadow if not at the end
            setShowRightShadow(scrollLeft < scrollWidth - clientWidth - 1)
        }

        const syncScroll = () => {
            if (fixedScrollbar.scrollLeft !== tableContainer.scrollLeft) {
                fixedScrollbar.scrollLeft = tableContainer.scrollLeft
            }
            updateShadowVisibility()
        }

        const syncScrollReverse = () => {
            if (tableContainer.scrollLeft !== fixedScrollbar.scrollLeft) {
                tableContainer.scrollLeft = fixedScrollbar.scrollLeft
            }
            updateShadowVisibility()
        }

        // Initial update
        updateScrollbar()
        updateShadowVisibility()

        // Update on resize
        const resizeObserver = new ResizeObserver(() => {
            updateScrollbar()
            updateShadowVisibility()
        })
        resizeObserver.observe(tableContainer)

        const container = tableContainer.closest('.fr-container')
        if (container) {
            resizeObserver.observe(container)
        }

        // Sync table scroll to fixed scrollbar
        tableContainer.addEventListener('scroll', syncScroll, { passive: true })
        // Sync fixed scrollbar to table
        fixedScrollbar.addEventListener('scroll', syncScrollReverse, { passive: true })

        // Initial sync
        syncScroll()

        // Update on window resize
        const handleResize = () => {
            updateScrollbar()
            updateShadowVisibility()
        }
        window.addEventListener('resize', handleResize)

        return () => {
            resizeObserver.disconnect()
            tableContainer.removeEventListener('scroll', syncScroll)
            fixedScrollbar.removeEventListener('scroll', syncScrollReverse)
            window.removeEventListener('resize', handleResize)
        }
    }, [users]) // Re-sync when users change

    // Helper function to check if user/domain is new (created less than 7 days ago)
    const isNew = (createdAt: string): boolean => {
        const createdDate = new Date(createdAt)
        const now = new Date()
        const diffTime = Math.abs(now.getTime() - createdDate.getTime())
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
        return diffDays <= 7
    }

    const tableData = users.map(user => {
        // Convert total_gwp from kgCO2-eq to gCO2-eq (multiply by 1000)
        const totalGwp = user.environmental_impact?.total_gwp
        const gwpInGrams = totalGwp !== null && totalGwp !== undefined
            ? (typeof totalGwp === 'number' ? totalGwp : parseFloat(String(totalGwp)) || 0) * 1000
            : null
        const gwpDisplay = gwpInGrams !== null ? `${gwpInGrams.toFixed(2)} gCO2-eq` : '-'

        // Filter roles for the selected organization
        const userRolesForOrg = orgId ? (user.roles?.filter(role => role.org_id === orgId) || []) : []

        // Create role tags
        const roleTags = userRolesForOrg
            .filter(role => ROLE_LABELS[role.role_name])
            .map((role, index) => (
                <Tag
                    key={`${role.role_id}-${index}`}
                    small
                    nativeButtonProps={{
                        style: {
                            backgroundColor: ROLE_COLORS[role.role_name] || DEFAULT_ROLE_COLOR,
                            color: 'var(--grey-113-625)'
                        }
                    }}
                >
                    {ROLE_LABELS[role.role_name]}
                </Tag>
            ))

        const baseRow: (string | React.ReactElement)[] = [
            <div key="email" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                {isNew(user.created_at) && (
                    <Badge severity="info" small>
                        Nouveau
                    </Badge>
                )}
                <Tooltip kind="hover" title={user.user_email}>
                    <span
                        style={{
                            maxWidth: '250px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            display: 'block',
                            minWidth: 0
                        }}
                    >
                        {user.user_email}
                    </span>
                </Tooltip>
            </div>,
            user.registration_method || '-',
            gwpDisplay,
            formatDateOnly(user.created_at) || 'Date inconnue',
            user.last_login ? formatDateOnly(user.last_login) : '-',
            roleTags.length > 0 ? (
                <div key="roles" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {roleTags}
                </div>
            ) : ''
        ]

        if (!isReadOnlyMode) {
            // Check if user can be deleted (registration_method must include "email")
            const canDelete = user.registration_method?.toLowerCase().includes('email') ?? false

            baseRow.push(
                <div key="actions" style={{ display: 'flex', gap: '0.5rem' }}>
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
            )
        }

        return baseRow
    })

    const columns: { key: SortColumn; label: string }[] = [
        { key: 'email', label: 'Adresse email' },
        { key: 'type_ajout', label: 'Type d\'ajout' },
        { key: 'impact_co2', label: 'Impact CO2' },
        { key: 'created_at', label: 'Date de création' },
        { key: 'last_activity', label: 'Dernière activité' }
    ]

    return (
        <>
            <div style={{ position: 'relative' }}>
                {/* Left shadow gradient */}
                {showLeftShadow && (
                    <div
                        style={{
                            position: 'absolute',
                            left: 0,
                            top: 0,
                            bottom: 0,
                            width: '20px',
                            background: 'linear-gradient(to right, rgba(0, 0, 0, 0.1), transparent)',
                            pointerEvents: 'none',
                            zIndex: 10
                        }}
                    />
                )}
                {/* Right shadow gradient */}
                {showRightShadow && (
                    <div
                        style={{
                            position: 'absolute',
                            right: 0,
                            top: 0,
                            bottom: 0,
                            width: '20px',
                            background: 'linear-gradient(to left, rgba(0, 0, 0, 0.1), transparent)',
                            pointerEvents: 'none',
                            zIndex: 10
                        }}
                    />
                )}
                <div
                    ref={tableContainerRef}
                    className="fr-table users-table-container"
                    style={{
                        overflowX: 'auto',
                        width: '100%',
                        scrollbarWidth: 'none', // Firefox
                        msOverflowStyle: 'none' // IE and Edge
                    }}
                >
                    <style>{`
                        .users-table-container::-webkit-scrollbar {
                            display: none;
                        }
                    `}</style>
                    <table className="fr-table__content" style={{ width: '100%', boxShadow: 'none' }}>
                        <thead>
                            <tr>
                                {columns.map(({ key, label }) => (
                                    <th
                                        key={key}
                                        className="fr-cell--sort"
                                        style={{
                                            verticalAlign: 'middle',
                                            ...(key === 'email' ? { maxWidth: '350px', width: '350px' } : {})
                                        }}
                                    >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%' }}>
                                            <span>{label}</span>
                                            <button
                                                className="fr-btn fr-btn--sort"
                                                onClick={() => onSort(key)}
                                                aria-label={`Trier par ${label}`}
                                                style={{
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    flexShrink: 0
                                                }}
                                            >
                                                {sortColumn === key && sortDirection && (
                                                    <span className={`fr-icon fr-icon-${sortDirection === 'asc' ? 'sort-asc' : 'sort-desc'}`} aria-hidden="true" />
                                                )}
                                                {sortColumn !== key && (
                                                    <span className="fr-icon fr-icon-sort-asc" aria-hidden="true" style={{ opacity: 0.3 }} />
                                                )}
                                            </button>
                                        </div>
                                    </th>
                                ))}
                                <th style={{ verticalAlign: 'middle' }}>Roles</th>
                                {!isReadOnlyMode && (
                                    <th style={{ verticalAlign: 'middle', width: '100px' }}>Actions</th>
                                )}
                            </tr>
                        </thead>
                        <tbody>
                            {tableData.map((row, index) => (
                                <tr key={users[index]?.user_id || index}>
                                    {row.map((cell, cellIndex) => (
                                        <td key={cellIndex}>{cell}</td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
            {/* Fixed scrollbar at bottom of viewport */}
            <div
                ref={fixedScrollbarRef}
                style={{
                    position: 'fixed',
                    bottom: 0,
                    left: 0,
                    height: '17px', // Standard scrollbar height
                    overflowX: 'auto',
                    overflowY: 'hidden',
                    zIndex: 1000,
                    pointerEvents: 'auto'
                }}
            >
                <div style={{
                    width: '100%',
                    height: '1px'
                }} />
            </div>
        </>
    )
}

