import { useLocation, Link } from 'react-router-dom'
import { useMemo } from 'react'
import { SideMenu } from '@codegouvfr/react-dsfr/SideMenu'
import type { SideMenuProps } from '@codegouvfr/react-dsfr/SideMenu'
import { Button } from '@codegouvfr/react-dsfr/Button'
import { Tooltip } from '@codegouvfr/react-dsfr/Tooltip'
import { createModal } from '@codegouvfr/react-dsfr/Modal'
import { useAuth } from '@/contexts/AuthContext'
import { useSidebar } from '@/contexts/SidebarContext'
import sofiaLogo from '@/assets/sofia_logo.svg'

export function Sidebar() {
    const location = useLocation()
    const { currentUser, logout } = useAuth()
    const { isCollapsed, toggleCollapse } = useSidebar()
    const logoutModal = useMemo(() => createModal({ id: 'logout-modal', isOpenedByDefault: false }), [])

    // Check if user has CORPUS_MANAGER or PRODUCT_OWNER role
    const hasCorpusManagerRole = currentUser?.roles?.some(
        role => role.role_name === 'CORPUS_MANAGER'
    ) ?? false

    const hasProductOwnerRole = currentUser?.roles?.some(
        role => role.role_name === 'PRODUCT_OWNER'
    ) ?? false

    const hasAdminRole = currentUser?.roles?.some(
        role => role.role_name === 'Admin'
    ) ?? false

    const hasBaseDocumentaireAccess = hasCorpusManagerRole || hasProductOwnerRole
    const hasUsersAccess = hasCorpusManagerRole || hasProductOwnerRole

    const navigation: SideMenuProps.Item[] = [
        ...(hasBaseDocumentaireAccess ? [
            {
                text: 'Gestion de la base',
                linkProps: { to: '/base-documentaire' } as any
            }
        ] : []),
        ...(hasCorpusManagerRole ? [
            {
                text: 'Ingestions passées',
                linkProps: { to: '/ingestions' } as any
            }
        ] : []),
        ...(hasUsersAccess ? [
            {
                text: 'Gestion des utilisateurs',
                linkProps: { to: '/users' } as any
            }
        ] : []),
        ...(hasAdminRole ? [
            {
                text: 'Gestion des organisations',
                linkProps: { to: '/organizations' } as any
            }
        ] : [])
    ]

    // Marquer l'item actif et ajouter l'icône
    const itemsWithActiveState = navigation.map(item => {
        if ('linkProps' in item && item.linkProps) {
            const linkProps = item.linkProps as { to?: string; href?: string }
            const path = linkProps.to || linkProps.href
            const isActive = (location.pathname).includes(path ?? '')
            const itemText = typeof item.text === 'string' ? item.text : ''

            // Determine icon based on item text
            let iconClass = "fr-icon-folder-2-line"
            if (itemText === 'Ingestions passées') {
                iconClass = isActive ? "fr-icon-file-download-fill" : "fr-icon-file-download-line"
            } else if (itemText === 'Gestion des utilisateurs') {
                iconClass = isActive ? "fr-icon-user-fill" : "fr-icon-user-line"
            } else if (itemText === 'Gestion de la base') {
                iconClass = isActive ? "fr-icon-folder-2-fill" : "fr-icon-folder-2-line"
            } else if (itemText === 'Gestion des organisations') {
                iconClass = isActive ? "fr-icon-building-fill" : "fr-icon-building-line"
            }

            return {
                ...item,
                text: (
                    <span className="fr-text--sm" style={{ display: 'flex', alignItems: 'start', gap: '0.5rem' }}>
                        <i
                            className={iconClass}
                            style={{
                                fontSize: '16px',
                                lineHeight: '16px',
                                width: '16px',
                                height: '16px',
                                display: 'inline-block',
                                color: isActive ? 'var(--blue-france-500, #000091)' : 'inherit'
                            }}
                            aria-hidden="true"
                        />
                        {item.text}
                    </span>
                ),
                isActive
            }
        }
        return item
    })

    const handleLogout = () => {
        logoutModal.open()
    }

    const handleLogoutConfirm = () => {
        logoutModal.close()
        logout()
    }

    const handleLogoutCancel = () => {
        logoutModal.close()
    }

    return (
        <>
            <aside
                className="fr-sidemenu-wrapper fr-my-2w"
                style={{
                    height: '100vh',
                    display: 'flex',
                    flexDirection: 'column',
                    position: 'sticky',
                    top: 0,
                    transition: 'width 0.3s ease'
                }}
            >
                {!isCollapsed && (
                    <>
                        <Button
                            iconId="fr-icon-layout-left-line"
                            onClick={toggleCollapse}
                            priority="tertiary no outline"
                            size="small"
                            title="Réduire le menu"
                            style={{
                                position: 'absolute',
                                top: '1rem',
                                right: '1rem',
                                zIndex: 10
                            }}
                        />
                        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
                            <SideMenu
                                title={
                                    <div className="flex items-center gap-3">
                                        <img src={sofiaLogo} alt="SofIA" className="w-8 h-8" />
                                        <span className="fr-h6">SofIA</span>
                                    </div>
                                }
                                items={itemsWithActiveState}
                                burgerMenuButtonText="Menu"
                                sticky={true}
                                fullHeight={true}
                            />
                        </div>
                        <div style={{
                            paddingLeft: '1rem',
                            paddingRight: '1rem',
                            paddingBottom: '2rem',
                            flexShrink: 0
                        }}>
                            <Button
                                iconId="fr-icon-logout-box-r-line"
                                onClick={handleLogout}
                                priority="tertiary no outline"
                                size="small"
                                title="Déconnexion"
                                style={{
                                    width: '100%',
                                    justifyContent: 'flex-start'
                                }}
                            >
                                Déconnexion
                            </Button>
                        </div>
                    </>
                )}
                {isCollapsed && (
                    <div style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        padding: '1rem',
                        height: '100%',
                        gap: '1rem',
                        minHeight: 0
                    }}>
                        <div style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '1rem',
                            flexShrink: 0
                        }}>
                            <img src={sofiaLogo} alt="SofIA" className="w-8 h-8" />
                            <Button
                                iconId="fr-icon-layout-left-line"
                                onClick={toggleCollapse}
                                priority="tertiary no outline"
                                size="small"
                                title="Développer le menu"
                            />
                        </div>
                        <div style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.5rem',
                            width: '100%',
                            flex: 1,
                            overflowY: 'auto',
                            minHeight: 0
                        }}>
                            {itemsWithActiveState.map((item, index) => {
                                if ('linkProps' in item && item.linkProps) {
                                    const linkProps = item.linkProps as { to?: string; href?: string }
                                    const path = linkProps.to || linkProps.href
                                    const isActive = location.pathname.includes(path ?? '')
                                    let itemText = typeof item.text === 'string' ? item.text : ''

                                    // Determine icon based on path or item text
                                    let iconClass = "fr-icon-folder-2-line"
                                    if (path === '/ingestions') {
                                        iconClass = isActive ? "fr-icon-file-download-fill" : "fr-icon-file-download-line"
                                        itemText = 'Ingestions passées'
                                    } else if (path === '/users' || itemText === 'Gestion des utilisateurs') {
                                        iconClass = isActive ? "fr-icon-user-fill" : "fr-icon-user-line"
                                        itemText = 'Gestion des utilisateurs'
                                    } else if (path === '/base-documentaire' || itemText === 'Gestion de la base') {
                                        iconClass = isActive ? "fr-icon-folder-2-fill" : "fr-icon-folder-2-line"
                                        itemText = 'Gestion de la base'
                                    } else if (path === '/organizations' || itemText === 'Gestion des organisations') {
                                        iconClass = isActive ? "fr-icon-building-fill" : "fr-icon-building-line"
                                        itemText = 'Gestion des organisations'
                                    }

                                    return (
                                        <Tooltip key={index} kind="hover" title={itemText}>
                                            <Link
                                                to={path || '#'}
                                                style={{
                                                    display: 'flex',
                                                    justifyContent: 'center',
                                                    alignItems: 'center',
                                                    width: '100%',
                                                    padding: '0.75rem',
                                                    borderRadius: '4px',
                                                    textDecoration: 'none',
                                                    transition: 'all 0.2s ease'
                                                }}
                                                className="sidebar-link"
                                            >
                                                <i
                                                    className={iconClass}
                                                    style={{
                                                        fontSize: '16px',
                                                        lineHeight: '16px',
                                                        width: '16px',
                                                        height: '16px',
                                                        display: 'inline-block',
                                                        color: isActive ? 'var(--blue-france-500, #000091)' : 'var(--text-default-grey, #3a3a3a)'
                                                    }}
                                                    aria-hidden="true"
                                                />
                                            </Link>
                                        </Tooltip>
                                    )
                                }
                                return null
                            })}
                        </div>
                        <div style={{
                            width: '100%',
                            paddingLeft: '1rem',
                            paddingRight: '1rem',
                            paddingBottom: '2rem',
                            flexShrink: 0
                        }}>
                            <Tooltip kind="hover" title="Déconnexion">
                                <Button
                                    iconId="fr-icon-logout-box-r-line"
                                    onClick={handleLogout}
                                    priority="tertiary no outline"
                                    size="small"
                                    title="Déconnexion"
                                    style={{
                                        width: '100%',
                                        display: 'flex',
                                        justifyContent: 'center',
                                        alignItems: 'center'
                                    }}
                                />
                            </Tooltip>
                        </div>
                    </div>
                )}
            </aside>
            <logoutModal.Component
                title="Déconnexion"
                buttons={[
                    {
                        children: 'Annuler',
                        priority: 'secondary',
                        onClick: handleLogoutCancel
                    },
                    {
                        children: 'Déconnexion',
                        priority: 'primary',
                        onClick: handleLogoutConfirm
                    }
                ]}
            >
                <p>
                    Êtes-vous sûr de vouloir vous déconnecter ?
                </p>
            </logoutModal.Component>
        </>
    )
}
