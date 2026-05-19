import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'

interface RoleProtectedRouteProps {
    children: ReactNode
    requiredRole: string | string[]
}

export function RoleProtectedRoute({ children, requiredRole }: RoleProtectedRouteProps) {
    const { currentUser, loading, authenticated } = useAuth()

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

    // Wait for currentUser to be loaded before checking roles
    // This prevents redirecting to unauthorized during page refresh
    if (authenticated && currentUser === null) {
        return (
            <div className="fr-container" style={{ padding: '2rem', textAlign: 'center' }}>
                <p>Chargement...</p>
            </div>
        )
    }

    // Check if user has any of the required roles
    const requiredRoles = Array.isArray(requiredRole) ? requiredRole : [requiredRole]
    const hasRequiredRole = currentUser?.roles?.some(
        role => requiredRoles.includes(role.role_name)
    ) ?? false

    if (!hasRequiredRole) {
        return <Navigate to="/unauthorized" replace />
    }

    return <>{children}</>
}

