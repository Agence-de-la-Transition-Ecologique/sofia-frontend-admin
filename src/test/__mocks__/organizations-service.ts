// Mock for organizations-service
class MockOrganizationsService {
    getAll = jest.fn(() => Promise.resolve([
        {
            org_id: 'org-1',
            organization_name: 'Organization 1',
            created_at: '2024-01-01T00:00:00Z',
            updated_at: '2024-01-01T00:00:00Z',
            is_active: true
        },
        {
            org_id: 'org-2',
            organization_name: 'Organization 2',
            created_at: '2024-01-01T00:00:00Z',
            updated_at: '2024-01-01T00:00:00Z',
            is_active: true
        }
    ]))

    getById = jest.fn((id: string) => Promise.resolve({
        org_id: id,
        organization_name: `Organization ${id}`,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
        is_active: true
    }))
}

const mockOrganizationsService = new MockOrganizationsService()
export default mockOrganizationsService

