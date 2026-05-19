import type { ReactNode } from 'react'
import { Sidebar } from './sidebar'
import { useSidebar } from '@/contexts/SidebarContext'

interface LayoutProps {
    children: ReactNode
}

export function Layout({ children }: LayoutProps) {
    const { isCollapsed } = useSidebar()

    return (
        <div
            style={{
                minHeight: '100vh',
                background: 'linear-gradient(to bottom, #ffffff, var(--blue-france-975-75, #f5f5fe))'
            }}
        >
            <div className="fr-container fr-container--fluid fr-px-2w" style={{ minHeight: '100vh' }}>
                <div className="fr-grid-row" style={{ minHeight: '100vh' }}>
                    {/* Sidebar */}
                    <div
                        className={isCollapsed ? "fr-col-12 fr-col-md-1" : "fr-col-12 fr-col-md-2"}
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            transition: 'all 0.3s ease'
                        }}
                    >
                        <Sidebar />
                    </div>

                    {/* Main Content */}
                    <div
                        className={isCollapsed ? "fr-col-12 fr-col-md-11" : "fr-col-12 fr-col-md-10"}
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            transition: 'all 0.3s ease'
                        }}
                    >
                        <main className="fr-py-2w" style={{ flex: 1 }}>
                            <div
                                style={{
                                    backgroundColor: '#ffffff',
                                    borderRadius: '24px',
                                    padding: '2rem',
                                    border: '1px solid var(--border-default-grey)'
                                }}
                            >
                                {children}
                            </div>
                        </main>
                    </div>
                </div>
            </div>
        </div>
    )
}
