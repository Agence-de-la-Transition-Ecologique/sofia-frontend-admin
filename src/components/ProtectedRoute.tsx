import type { ReactNode } from 'react'
import { useAuth } from '@/contexts/AuthContext'

interface ProtectedRouteProps {
    children: ReactNode
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
    const { authenticated, loading } = useAuth()
    if (loading) {
        return (
            <div className="fr-container" style={{ padding: '2rem', textAlign: 'center' }}>
                <p>Chargement...</p>
            </div>
        )
    }

    if (!authenticated) {
        return null // Keycloak will handle the redirect
    }

    return <>{children}</>
}

