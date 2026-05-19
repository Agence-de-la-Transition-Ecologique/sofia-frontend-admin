import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import keycloakService from '@/services/keycloak-service'

export function AuthCallback() {
    const navigate = useNavigate()
    const { authenticated, loading } = useAuth()

    useEffect(() => {
        // Wait for AuthContext to finish loading and process the callback
        if (!loading) {
            // Give Keycloak a moment to process the callback URL parameters
            const checkAuth = setTimeout(() => {
                const isAuthenticated = keycloakService.isAuthenticated() ?? authenticated

                if (isAuthenticated) {
                    // User is authenticated, redirect to home
                    console.log('[AuthCallback] User authenticated, redirecting to home')
                    navigate('/', { replace: true })
                } else {
                    // User is not authenticated, redirect to login
                    console.log('[AuthCallback] User not authenticated, redirecting to login')
                    try {
                        keycloakService.login()
                    } catch (error) {
                        console.error('[AuthCallback] Failed to redirect to login:', error)
                        // Fallback: navigate to home and let ProtectedRoute handle it
                        navigate('/', { replace: true })
                    }
                }
            }, 100) // Small delay to allow Keycloak to process URL parameters

            return () => clearTimeout(checkAuth)
        }
    }, [authenticated, loading, navigate])

    // Show loading state while processing
    return (
        <div className="fr-container" style={{ padding: '2rem', textAlign: 'center' }}>
            <p>Authentification en cours...</p>
        </div>
    )
}

