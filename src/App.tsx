import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from '@/contexts/AuthContext'
import { useAuth } from '@/contexts/AuthContext'
import { SidebarProvider } from '@/contexts/SidebarContext'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { RoleProtectedRoute } from '@/components/RoleProtectedRoute'
import { Layout } from '@/components/layout'
import { Users } from '@/pages/users'
import { UsersOrganizations } from '@/pages/users-organizations'
import { Organizations } from '@/pages/organizations'
import { Corpus } from '@/pages/corpus'
import { Documents } from '@/pages/documents'
import { Ingestions } from '@/pages/ingestions'
import { IngestionDetail } from '@/pages/ingestion-detail'
import { Unauthorized } from '@/pages/unauthorized'
import { AuthCallback } from '@/pages/auth-callback'

function RootRedirect() {
  const { currentUser, loading } = useAuth()

  if (loading) {
    return (
      <div className="fr-container" style={{ padding: '2rem', textAlign: 'center' }}>
        <p>Chargement...</p>
      </div>
    )
  }

  if (!currentUser) {
    return null
  }

  // Check if user has CORPUS_MANAGER or PRODUCT_OWNER role
  const hasCorpusManagerRole = currentUser.roles?.some(
    role => role.role_name === 'CORPUS_MANAGER'
  ) ?? false

  const hasProductOwnerRole = currentUser.roles?.some(
    role => role.role_name === 'PRODUCT_OWNER'
  ) ?? false

  if (hasCorpusManagerRole || hasProductOwnerRole) {
    return <Navigate to="/base-documentaire" replace />
  }

  return <Navigate to="/unauthorized" replace />
}

function App() {
  return (
    <AuthProvider>
      <SidebarProvider>
        <Router>
          <Routes>
            {/* Auth callback route - should not be protected */}
            <Route path="/auth/callback" element={<AuthCallback />} />

            {/* Protected routes */}
            <Route
              path="/*"
              element={
                <ProtectedRoute>
                  <Layout>
                    <Routes>
                      <Route path="/" element={<RootRedirect />} />
                      <Route
                        path="/users"
                        element={
                          <RoleProtectedRoute requiredRole={['CORPUS_MANAGER', 'PRODUCT_OWNER']}>
                            <UsersOrganizations />
                          </RoleProtectedRoute>
                        }
                      />
                      <Route
                        path="/users/:orgId"
                        element={
                          <RoleProtectedRoute requiredRole={['CORPUS_MANAGER', 'PRODUCT_OWNER']}>
                            <Users />
                          </RoleProtectedRoute>
                        }
                      />
                      <Route
                        path="/base-documentaire"
                        element={
                          <RoleProtectedRoute requiredRole={['CORPUS_MANAGER', 'PRODUCT_OWNER']}>
                            <Corpus />
                          </RoleProtectedRoute>
                        }
                      />
                      <Route path="/base-documentaire/:corpusId" element={
                        <RoleProtectedRoute requiredRole={['CORPUS_MANAGER', 'PRODUCT_OWNER']}>
                          <Documents />
                        </RoleProtectedRoute>
                      } />
                      <Route
                        path="/ingestions"
                        element={
                          <RoleProtectedRoute requiredRole="CORPUS_MANAGER">
                            <Ingestions />
                          </RoleProtectedRoute>
                        }
                      />
                      <Route
                        path="/ingestions/:ingestionId"
                        element={
                          <RoleProtectedRoute requiredRole="CORPUS_MANAGER">
                            <IngestionDetail />
                          </RoleProtectedRoute>
                        }
                      />
                      <Route
                        path="/organizations"
                        element={
                          <RoleProtectedRoute requiredRole="Admin">
                            <Organizations />
                          </RoleProtectedRoute>
                        }
                      />
                      <Route path="/unauthorized" element={<Unauthorized />} />
                      {/* Catch-all route for unknown URLs - redirect to root */}
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                  </Layout>
                </ProtectedRoute>
              }
            />
          </Routes>
        </Router>
      </SidebarProvider>
    </AuthProvider>
  )
}

export default App
