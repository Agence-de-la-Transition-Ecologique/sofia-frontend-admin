// Mock services before importing App to avoid import.meta parsing issues
// Using jest.mock with factory function that imports the mocks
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
        getUsers: jest.fn(() => Promise.resolve({ users: [], total: 0 })),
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

jest.mock('../services/documents-service', () => {
    const mockService = {
        getByCorpusId: jest.fn(() => Promise.resolve({ documents: [], total: 0 })),
        getById: jest.fn(),
        search: jest.fn(() => Promise.resolve([]))
    }
    return {
        __esModule: true,
        default: mockService,
        documentsService: mockService
    }
})

import { render, screen, waitFor } from '@testing-library/react'
import App from '../App'

describe('App', () => {
    it('renders the app with sidebar', async () => {
        render(<App />)

        // Wait for authentication to complete and app to render
        await waitFor(() => {
            const logo = screen.getByText('SofIA')
            expect(logo).toBeTruthy()
        }, { timeout: 3000 })
    })
})

