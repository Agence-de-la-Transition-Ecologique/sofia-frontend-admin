// Mock for corpus-service
let mockCorpuses = [
    {
        corpus_id: 'corpus-1',
        organization_id: 'org-1',
        user_id: 'user-1',
        name: 'Corpus 1',
        description: 'Description 1',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
        is_active: true
    },
    {
        corpus_id: 'corpus-2',
        organization_id: 'org-1',
        user_id: 'user-2',
        name: 'Corpus 2',
        description: 'Description 2',
        created_at: '2024-01-02T00:00:00Z',
        updated_at: '2024-01-02T00:00:00Z',
        is_active: true
    },
    {
        corpus_id: 'corpus-3',
        organization_id: 'org-2',
        user_id: 'user-1',
        name: 'Corpus 3',
        description: 'Description 3',
        created_at: '2024-01-03T00:00:00Z',
        updated_at: '2024-01-03T00:00:00Z',
        is_active: true
    }
]

class MockCorpusService {
    getAll = jest.fn(() => Promise.resolve([...mockCorpuses]))
    
    getById = jest.fn((id: string) => {
        const corpus = mockCorpuses.find(c => c.corpus_id === id)
        if (!corpus) throw new Error(`Corpus ${id} not found`)
        return Promise.resolve({ ...corpus })
    })
    
    create = jest.fn((payload: { name: string; description: string; organization_id: string }) => {
        const newCorpus = {
            corpus_id: `corpus-${Date.now()}`,
            organization_id: payload.organization_id,
            user_id: 'current-user',
            name: payload.name,
            description: payload.description,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            is_active: true
        }
        mockCorpuses.push(newCorpus)
        return Promise.resolve(newCorpus)
    })
    
    update = jest.fn((id: string, payload: { name: string; description: string }) => {
        const index = mockCorpuses.findIndex(c => c.corpus_id === id)
        if (index === -1) throw new Error(`Corpus ${id} not found`)
        mockCorpuses[index] = { ...mockCorpuses[index], ...payload, updated_at: new Date().toISOString() }
        return Promise.resolve(mockCorpuses[index])
    })
    
    delete = jest.fn((id: string) => {
        const index = mockCorpuses.findIndex(c => c.corpus_id === id)
        if (index === -1) throw new Error(`Corpus ${id} not found`)
        mockCorpuses.splice(index, 1)
        return Promise.resolve()
    })

    reset = () => {
        mockCorpuses = [
            {
                corpus_id: 'corpus-1',
                organization_id: 'org-1',
                user_id: 'user-1',
                name: 'Corpus 1',
                description: 'Description 1',
                created_at: '2024-01-01T00:00:00Z',
                updated_at: '2024-01-01T00:00:00Z',
                is_active: true
            },
            {
                corpus_id: 'corpus-2',
                organization_id: 'org-1',
                user_id: 'user-2',
                name: 'Corpus 2',
                description: 'Description 2',
                created_at: '2024-01-02T00:00:00Z',
                updated_at: '2024-01-02T00:00:00Z',
                is_active: true
            },
            {
                corpus_id: 'corpus-3',
                organization_id: 'org-2',
                user_id: 'user-1',
                name: 'Corpus 3',
                description: 'Description 3',
                created_at: '2024-01-03T00:00:00Z',
                updated_at: '2024-01-03T00:00:00Z',
                is_active: true
            }
        ]
    }
}

const mockCorpusService = new MockCorpusService()
export default mockCorpusService

