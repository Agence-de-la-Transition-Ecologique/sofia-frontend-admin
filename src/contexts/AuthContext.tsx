import { createContext, useContext, useEffect, useState, useRef } from 'react'
import type { ReactNode } from 'react'
import keycloakService from '@/services/keycloak-service'
import usersService from '@/services/users-service'
import type { User } from '@/interfaces/user'

interface AuthContextType {
    authenticated: boolean
    loading: boolean
    error: Error | null
    currentUser: User | null
    logout: () => void
    getToken: () => string | undefined
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

interface AuthProviderProps {
    children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
    const [authenticated, setAuthenticated] = useState(false)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<Error | null>(null)
    const [currentUser, setCurrentUser] = useState<User | null>(null)
    const isMountedRef = useRef(true)

    useEffect(() => {
        isMountedRef.current = true

        // Initialize Keycloak - all options are configured in the service
        // Keycloak will automatically process the callback URL if we're on /auth/callback
        keycloakService
            .init()
            .then(async (isAuthenticated) => {
                if (!isMountedRef.current) return

                setAuthenticated(isAuthenticated)
                setLoading(false)

                // If authenticated, fetch the current user
                if (isAuthenticated) {
                    try {
                        const user = await usersService.getCurrentUser()
                        // Check mounted state AFTER async operation
                        if (!isMountedRef.current) return

                        setCurrentUser(user)
                    } catch (error) {
                        console.error('[AuthContext] Failed to fetch current user:', error)
                        // Don't set error state here as authentication is still valid
                        // The user fetch might fail due to network issues, but auth is OK
                        // Only log error if component is still mounted
                        if (!isMountedRef.current) return
                    }
                } else {
                    // With check-sso, we need to manually redirect to login if not authenticated
                    // (except on the callback route where the callback component handles it)
                    if (window.location.pathname !== '/auth/callback') {
                        try {
                            keycloakService.login()
                        } catch (error) {
                            console.error('[AuthContext] Failed to redirect to login:', error)
                            if (isMountedRef.current) {
                                setError(error instanceof Error ? error : new Error(String(error)))
                            }
                        }
                    }
                }
            })
            .catch((err) => {
                if (!isMountedRef.current) return
                setLoading(false)
                setError(err instanceof Error ? err : new Error(String(err)))
                console.error('Failed to initialize Keycloak:', err)
                // Log detailed error information
                if (err && typeof err === 'object' && 'error' in err) {
                    console.error('Keycloak error:', (err as any).error)
                    console.error('Error description:', (err as any).error_description)
                }
            })

        // Listen for token updates
        keycloakService.onTokenExpired(() => {
            keycloakService.updateToken().catch(() => {
                try {
                    keycloakService.login()
                } catch (error) {
                    console.error('[AuthContext] Failed to redirect to login after token update:', error)
                    setError(error instanceof Error ? error : new Error(String(error)))
                }
            })
        })

        // Listen for authentication events
        keycloakService.onAuthSuccess(async () => {
            if (!isMountedRef.current) return
            setAuthenticated(true)
            // Fetch current user after successful authentication
            try {
                const user = await usersService.getCurrentUser()
                // Check mounted state AFTER async operation
                if (!isMountedRef.current) return

                setCurrentUser(user)
            } catch (error) {
                console.error('[AuthContext] Failed to fetch current user after auth success:', error)
                // Only log error if component is still mounted
                if (!isMountedRef.current) return
            }
        })

        keycloakService.onAuthLogout(() => {
            if (!isMountedRef.current) return
            setAuthenticated(false)
            setCurrentUser(null)
        })

        return () => {
            isMountedRef.current = false
        }
    }, [])

    const logout = () => {
        try {
            setCurrentUser(null)
            keycloakService.logout()
        } catch (error) {
            console.error('[AuthContext] Logout error:', error)
            setError(error instanceof Error ? error : new Error(String(error)))
        }
    }

    const getToken = () => {
        return keycloakService.getToken()
    }

    return (
        <AuthContext.Provider value={{
            authenticated,
            loading,
            error,
            currentUser,
            logout,
            getToken
        }}>
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    const context = useContext(AuthContext)
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider')
    }
    return context
}

