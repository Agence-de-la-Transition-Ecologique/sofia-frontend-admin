// Mock for users-service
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

    getUsers: jest.fn(() => {
        const users = [
            {
                user_id: 'user-1',
                username: 'user1',
                user_email: 'user1@example.com',
                org_id: 'org-1',
                organization: {
                    org_id: 'org-1',
                    organization_name: 'Test Org',
                    created_at: '2024-01-01T00:00:00Z',
                    updated_at: '2024-01-01T00:00:00Z',
                    is_active: true
                },
                roles: [],
                created_at: '2024-01-01T00:00:00Z',
                updated_at: '2024-01-01T00:00:00Z',
                is_active: true,
                last_login: '2024-01-01T00:00:00Z'
            },
            {
                user_id: 'user-2',
                username: 'user2',
                user_email: 'user2@example.com',
                org_id: 'org-1',
                organization: {
                    org_id: 'org-1',
                    organization_name: 'Test Org',
                    created_at: '2024-01-01T00:00:00Z',
                    updated_at: '2024-01-01T00:00:00Z',
                    is_active: true
                },
                roles: [],
                created_at: '2024-01-01T00:00:00Z',
                updated_at: '2024-01-01T00:00:00Z',
                is_active: true,
                last_login: '2024-01-01T00:00:00Z'
            }
        ]
        return Promise.resolve({ users, total: users.length })
    }),

    getUserById: jest.fn((id: string) => Promise.resolve({
        user_id: id,
        username: `user${id}`,
        user_email: `user${id}@example.com`,
        org_id: 'org-1',
        organization: {
            org_id: 'org-1',
            organization_name: 'Test Org',
            created_at: '2024-01-01T00:00:00Z',
            updated_at: '2024-01-01T00:00:00Z',
            is_active: true
        },
        roles: [],
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
        is_active: true,
        last_login: '2024-01-01T00:00:00Z'
    })),

    createUser: jest.fn(),
    updateUser: jest.fn(),
    deleteUser: jest.fn()
}

export const usersService = mockUsersService
export default mockUsersService

