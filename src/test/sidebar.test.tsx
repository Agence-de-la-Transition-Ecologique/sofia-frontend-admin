// Mock services before importing
jest.mock('../services/api-client', () => import('./__mocks__/api-client'))
jest.mock('../services/keycloak-service', () => import('./__mocks__/keycloak-service'))
jest.mock('../services/users-service', () => {
    const mockUsersService = {
        getCurrentUser: jest.fn(() => Promise.resolve({
            user_id: 'user-1',
            username: 'testuser',
            user_email: 'test@example.com',
            org_id: 'org-1',
            organization: {
                org_id: 'org-1',
                organization_name: 'Test Org',
                created_at: '2024-01-01T00:00:00Z',
                updated_at: '2024-01-01T00:00:00Z',
                is_active: true
            },
            roles: [
                {
                    role_id: 'role-1',
                    role_name: 'CORPUS_MANAGER',
                    org_id: 'org-1',
                    description: 'Corpus Manager role',
                    created_at: '2024-01-01T00:00:00Z',
                    updated_at: '2024-01-01T00:00:00Z'
                }
            ],
            created_at: '2024-01-01T00:00:00Z',
            updated_at: '2024-01-01T00:00:00Z',
            is_active: true,
            last_login: '2024-01-01T00:00:00Z'
        })),
        getUsers: jest.fn(() => Promise.resolve([])),
        getUserById: jest.fn(),
        createUser: jest.fn(),
        updateUser: jest.fn(),
        deleteUser: jest.fn()
    }
    return {
        __esModule: true,
        default: mockUsersService,
        usersService: mockUsersService
    }
})

import { render, screen } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { Sidebar } from '../components/sidebar'
import { SidebarProvider } from '../contexts/SidebarContext'
import type { User } from '../interfaces/user'

// Mock useAuth hook
const mockUseAuth = jest.fn()

jest.mock('../contexts/AuthContext', () => {
    const actual = jest.requireActual('../contexts/AuthContext')
    return {
        ...actual,
        useAuth: () => mockUseAuth()
    }
})

describe('Sidebar', () => {
    const renderSidebar = (user: User | null) => {
        mockUseAuth.mockReturnValue({ currentUser: user })
        return render(
            <BrowserRouter>
                <SidebarProvider>
                    <Sidebar />
                </SidebarProvider>
            </BrowserRouter>
        )
    }

    it('should not show "Gestion de la base" menu item when user does not have CORPUS_MANAGER role', () => {
        const user: User = {
            user_id: 'user-1',
            username: 'testuser',
            user_email: 'test@example.com',
            org_id: 'org-1',
            organization: {
                org_id: 'org-1',
                organization_name: 'Test Org',
                created_at: '2024-01-01T00:00:00Z',
                updated_at: '2024-01-01T00:00:00Z',
                is_active: true
            },
            roles: [
                {
                    role_id: 'role-1',
                    role_name: 'USER',
                    org_id: 'org-1',
                    description: 'User role',
                    created_at: '2024-01-01T00:00:00Z',
                    updated_at: '2024-01-01T00:00:00Z'
                }
            ],
            created_at: '2024-01-01T00:00:00Z',
            updated_at: '2024-01-01T00:00:00Z',
            is_active: true,
            last_login: '2024-01-01T00:00:00Z'
        }

        renderSidebar(user)

        expect(screen.queryByText('Gestion de la base')).not.toBeInTheDocument()
    })

    it('should show "Gestion de la base" menu item when user has CORPUS_MANAGER role', () => {
        const user: User = {
            user_id: 'user-1',
            username: 'testuser',
            user_email: 'test@example.com',
            org_id: 'org-1',
            organization: {
                org_id: 'org-1',
                organization_name: 'Test Org',
                created_at: '2024-01-01T00:00:00Z',
                updated_at: '2024-01-01T00:00:00Z',
                is_active: true
            },
            roles: [
                {
                    role_id: 'role-1',
                    role_name: 'CORPUS_MANAGER',
                    org_id: 'org-1',
                    description: 'Corpus Manager role',
                    created_at: '2024-01-01T00:00:00Z',
                    updated_at: '2024-01-01T00:00:00Z'
                }
            ],
            created_at: '2024-01-01T00:00:00Z',
            updated_at: '2024-01-01T00:00:00Z',
            is_active: true,
            last_login: '2024-01-01T00:00:00Z'
        }

        renderSidebar(user)

        expect(screen.getByText('Gestion de la base')).toBeInTheDocument()
    })

    it('should show "Gestion de la base" menu item when user has multiple roles including CORPUS_MANAGER', () => {
        const user: User = {
            user_id: 'user-1',
            username: 'testuser',
            user_email: 'test@example.com',
            org_id: 'org-1',
            organization: {
                org_id: 'org-1',
                organization_name: 'Test Org',
                created_at: '2024-01-01T00:00:00Z',
                updated_at: '2024-01-01T00:00:00Z',
                is_active: true
            },
            roles: [
                {
                    role_id: 'role-1',
                    role_name: 'USER',
                    org_id: 'org-1',
                    description: 'User role',
                    created_at: '2024-01-01T00:00:00Z',
                    updated_at: '2024-01-01T00:00:00Z'
                },
                {
                    role_id: 'role-2',
                    role_name: 'CORPUS_MANAGER',
                    org_id: 'org-1',
                    description: 'Corpus Manager role',
                    created_at: '2024-01-01T00:00:00Z',
                    updated_at: '2024-01-01T00:00:00Z'
                }
            ],
            created_at: '2024-01-01T00:00:00Z',
            updated_at: '2024-01-01T00:00:00Z',
            is_active: true,
            last_login: '2024-01-01T00:00:00Z'
        }

        renderSidebar(user)

        expect(screen.getByText('Gestion de la base')).toBeInTheDocument()
    })
})

