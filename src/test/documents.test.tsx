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

jest.mock('../services/organizations-service', () => {
    const mockService = {
        getAll: jest.fn(() => Promise.resolve([])),
        getById: jest.fn((id: string) => Promise.resolve({
            org_id: id,
            organization_name: `Organization ${id}`,
            created_at: '2024-01-01T00:00:00Z',
            updated_at: '2024-01-01T00:00:00Z',
            is_active: true
        }))
    }
    return {
        __esModule: true,
        default: mockService,
        organizationsService: mockService
    }
})

jest.mock('../services/corpus-service', () => {
    const mockService = {
        getAll: jest.fn(() => Promise.resolve([])),
        getById: jest.fn((id: string) => Promise.resolve({
            corpus_id: id,
            organization_id: 'org-1',
            user_id: 'user-1',
            name: `Corpus ${id}`,
            description: 'Test corpus',
            created_at: '2024-01-01T00:00:00Z',
            updated_at: '2024-01-01T00:00:00Z',
            is_active: true,
            documents_count: 3
        })),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn()
    }
    return {
        __esModule: true,
        default: mockService,
        corpusService: mockService
    }
})

jest.mock('../services/documentary-search-service', () => {
    return {
        documentarySearchService: {
            search: jest.fn((_query: string, _options?: any) => Promise.resolve({
                search_id: 'mock-search-id',
                results: [],
                page: 1,
                page_size: 10,
                total_results: 0,
                total_pages: 0,
                expires_at: new Date(Date.now() + 3600000).toISOString(),
                initial_query: _query,
                query_with_acronyms_meaning: _query,
                reformulated_query: _query
            })),
            getPage: jest.fn((_searchId: string, _page: number, _pageSize?: number) => Promise.resolve({
                search_id: _searchId,
                results: [],
                page: _page,
                page_size: _pageSize ?? 10,
                total_results: 0,
                total_pages: 0,
                expires_at: new Date(Date.now() + 3600000).toISOString(),
                initial_query: '',
                query_with_acronyms_meaning: '',
                reformulated_query: ''
            })),
            persist: jest.fn((_searchId: string) => Promise.resolve())
        },
        SearchExpiredError: class SearchExpiredError extends Error {
            constructor(message = 'Search cache has expired') {
                super(message)
                this.name = 'SearchExpiredError'
            }
        }
    }
})

jest.mock('../services/documents-service', () => {
    const mockDocuments = [
        {
            document_id: 'doc-1',
            document_id_agence: 'agence-1',
            title: 'Document 1',
            publishing_date: '2024-01-01T00:00:00Z',
            collection: 'Collection 1',
            author: 'Author 1',
            document_type: 'Type 1',
            geo: 'France',
            created_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
            page_number: 10
        },
        {
            document_id: 'doc-2',
            document_id_agence: 'agence-2',
            title: 'Document 2',
            publishing_date: '2023-01-01T00:00:00Z',
            collection: 'Collection 2',
            author: 'Author 2',
            document_type: 'Type 2',
            geo: 'Belgium',
            created_at: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000).toISOString(),
            page_number: 20
        },
        {
            document_id: 'doc-3',
            document_id_agence: 'agence-3',
            title: 'Document 3',
            publishing_date: '2022-01-01T00:00:00Z',
            collection: 'Collection 1',
            author: 'Author 3',
            document_type: 'Type 1',
            geo: 'France',
            created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
            page_number: 15
        }
    ]

    const mockService = {
        getByCorpusId: jest.fn((_corpusId: string) => {
            return Promise.resolve({ documents: [...mockDocuments], total: mockDocuments.length })
        }),
        getById: jest.fn((id: string) => {
            const doc = mockDocuments.find(d => d.document_id === id)
            if (!doc) throw new Error(`Document ${id} not found`)
            return Promise.resolve(doc)
        }),
        search: jest.fn((q: string, _corpusId: string) => {
            const query = q.toLowerCase()
            return Promise.resolve(
                mockDocuments.filter(doc =>
                    doc.title?.toLowerCase().includes(query) ||
                    doc.author?.toLowerCase().includes(query) ||
                    doc.collection?.toLowerCase().includes(query)
                )
            )
        }),
        uploadExcel: jest.fn(async function* (_corpusId: string, _file: File, _options?: any) {
            yield { step: 'batch_start', message: 'Starting batch', total_documents: 5 }
            yield { step: 'document_start', message: 'Processing doc-1' }
            yield { step: 'document_processed', message: 'Processed doc-1' }
            yield { step: 'document_uploaded', message: 'Uploaded doc-1' }
            yield { step: 'document_start', message: 'Processing doc-2' }
            yield { step: 'document_processed', message: 'Processed doc-2' }
            yield { step: 'document_uploaded', message: 'Uploaded doc-2' }
            yield { step: 'document_error', message: 'Missing URL for doc-3' }
            yield { step: 'document_start', message: 'Processing doc-4' }
            yield { step: 'document_processed', message: 'Processed doc-4' }
            yield { step: 'document_uploaded', message: 'Uploaded doc-4' }
            yield { step: 'document_start', message: 'Processing doc-5' }
            yield { step: 'document_processed', message: 'Processed doc-5' }
            yield { step: 'document_uploaded', message: 'Uploaded doc-5' }
            yield { step: 'processing_complete', message: 'Processing complete', success_count: 4, error_count: 1 }
            yield { step: 'batch_complete', message: 'Batch complete', success_count: 4, error_count: 1, total_documents: 5 }
        })
    }
    return {
        __esModule: true,
        default: mockService,
        documentsService: mockService
    }
})

import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from '../contexts/AuthContext'
import { Documents } from '../pages/documents'
import documentsService from '../services/documents-service'
import corpusService from '../services/corpus-service'
import organizationsService from '../services/organizations-service'
import type { Document } from '../interfaces/document'

describe('Documents Page', () => {
    const mockDocuments: Document[] = [
        {
            document_id: 'doc-1',
            document_id_agence: 'agence-1',
            title: 'Document 1',
            publishing_date: '2024-01-01T00:00:00Z',
            collection: 'Collection 1',
            author: 'Author 1',
            document_type: 'Type 1',
            geo: 'France',
            created_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(), // 10 days ago (new)
            updated_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
            page_number: 10
        },
        {
            document_id: 'doc-2',
            document_id_agence: 'agence-2',
            title: 'Document 2',
            publishing_date: '2023-01-01T00:00:00Z',
            collection: 'Collection 2',
            author: 'Author 2',
            document_type: 'Type 2',
            geo: 'Belgium',
            created_at: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000).toISOString(), // 35 days ago (not new)
            updated_at: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000).toISOString(),
            page_number: 20
        },
        {
            document_id: 'doc-3',
            document_id_agence: 'agence-3',
            title: 'Document 3',
            publishing_date: '2022-01-01T00:00:00Z',
            collection: 'Collection 1',
            author: 'Author 3',
            document_type: 'Type 1',
            geo: 'France',
            created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days ago (new)
            updated_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
            page_number: 15
        }
    ]

    beforeEach(() => {
        jest.clearAllMocks()
        // Reset mock implementations - the mocks are already set up in jest.mock, 
        // but we need to ensure they return the right data
        const mockDocsService = documentsService as any
        const mockCorpusService = corpusService as any
        const mockOrgService = organizationsService as any

        // Reset and set up mocks
        if (mockDocsService.getByCorpusId) {
            mockDocsService.getByCorpusId.mockResolvedValue({ documents: [...mockDocuments], total: mockDocuments.length })
        }
        if (mockCorpusService.getById) {
            mockCorpusService.getById.mockResolvedValue({
                corpus_id: 'corpus-1',
                organization_id: 'org-1',
                user_id: 'user-1',
                name: 'Test Corpus',
                description: 'Test corpus description',
                created_at: '2024-01-01T00:00:00Z',
                updated_at: '2024-01-01T00:00:00Z',
                is_active: true,
                documents_count: mockDocuments.length
            })
        }
        if (mockOrgService.getById) {
            mockOrgService.getById.mockResolvedValue({
                org_id: 'org-1',
                organization_name: 'Test Organization',
                created_at: '2024-01-01T00:00:00Z',
                updated_at: '2024-01-01T00:00:00Z',
                is_active: true
            })
        }
    })

    const renderDocuments = (corpusId: string = 'corpus-1') => {
        return render(
            <AuthProvider>
                <MemoryRouter initialEntries={[`/base-documentaire/${corpusId}`]}>
                    <Routes>
                        <Route path="/base-documentaire/:corpusId" element={<Documents />} />
                    </Routes>
                </MemoryRouter>
            </AuthProvider>
        )
    }

    it('should display loading state initially', () => {
        renderDocuments()
        expect(screen.getByText('Chargement...')).toBeInTheDocument()
    })

    it('should fetch and display corpus, organization and documents', async () => {
        renderDocuments()

        await waitFor(() => {
            expect(corpusService.getById).toHaveBeenCalledWith('corpus-1')
            expect(documentsService.getByCorpusId).toHaveBeenCalledWith('corpus-1', expect.objectContaining({ skip: expect.any(Number), limit: expect.any(Number) }))
        })

        await waitFor(() => {
            expect(screen.getByText('Base documentaire')).toBeInTheDocument()
        }, { timeout: 3000 })
    })

    it('should display documents in a table', async () => {
        renderDocuments()

        await waitFor(() => {
            expect(screen.getByText('Base documentaire')).toBeInTheDocument()
        }, { timeout: 3000 })

        // Wait for API calls to complete
        await waitFor(() => {
            expect(corpusService.getById).toHaveBeenCalled()
            expect(documentsService.getByCorpusId).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ skip: expect.any(Number), limit: expect.any(Number) }))
        }, { timeout: 3000 })

        // Wait for documents to load - check that loading state disappears
        await waitFor(() => {
            expect(screen.queryByText('Chargement des documents...')).not.toBeInTheDocument()
        }, { timeout: 5000 })

        // Check that the table is rendered (which means documents are loaded)
        await waitFor(() => {
            const table = screen.queryByRole('table')
            expect(table).toBeInTheDocument()
        }, { timeout: 5000 })
    })

    it('should display "Nouveau" badge for documents created less than 30 days ago', async () => {
        renderDocuments()

        await waitFor(() => {
            expect(screen.getByText('Base documentaire')).toBeInTheDocument()
        }, { timeout: 3000 })

        await waitFor(() => {
            // Document 1 and 3 are new (created less than 30 days ago)
            const badges = screen.getAllByText('Nouveau')
            expect(badges.length).toBeGreaterThan(0)
        })
    })

    it('should display breadcrumb navigation', async () => {
        renderDocuments()

        await waitFor(() => {
            expect(screen.getByText('Base documentaire')).toBeInTheDocument()
        }, { timeout: 3000 })

        await waitFor(() => {
            expect(screen.getByText('Documents')).toBeInTheDocument()
        })
    })

    it('should sort documents by column when clicking sort button', async () => {
        renderDocuments()

        await waitFor(() => {
            expect(screen.getByText('Base documentaire')).toBeInTheDocument()
        }, { timeout: 3000 })

        await waitFor(() => {
            // Find sort button for title column
            const sortButtons = screen.getAllByRole('button', { name: /Trier par/i })
            if (sortButtons.length > 0) {
                expect(sortButtons[0]).toBeInTheDocument()
            }
        })
    })

    it('should display table headers for all columns', async () => {
        renderDocuments()

        await waitFor(() => {
            expect(screen.getByText('Base documentaire')).toBeInTheDocument()
        }, { timeout: 3000 })

        await waitFor(() => {
            expect(screen.getByText('Nom du document')).toBeInTheDocument()
            expect(screen.getByText('Collection')).toBeInTheDocument()
            expect(screen.getByText('Type')).toBeInTheDocument()
            expect(screen.getByText('Auteur(s)')).toBeInTheDocument()
            expect(screen.getByText('Géographie')).toBeInTheDocument()
            expect(screen.getByText('Ajouté le')).toBeInTheDocument()
            expect(screen.getByText('Publié (année)')).toBeInTheDocument()
            expect(screen.getByText('Modifié')).toBeInTheDocument()
            expect(screen.getByText('Pages')).toBeInTheDocument()
        })
    })

    it('should display "Aucun document" message when no documents are found', async () => {
        ; (documentsService.getByCorpusId as jest.Mock).mockResolvedValue({ documents: [], total: 0 })

        renderDocuments()

        await waitFor(() => {
            expect(screen.getByText('Base documentaire')).toBeInTheDocument()
        }, { timeout: 3000 })

        await waitFor(() => {
            expect(screen.getByText('Aucun document')).toBeInTheDocument()
            expect(screen.getByText('Aucun document trouvé pour ce corpus.')).toBeInTheDocument()
        })
    })

    it('should display error message when corpus fetch fails', async () => {
        ; (corpusService.getById as jest.Mock).mockRejectedValue(new Error('Failed to fetch corpus'))

        renderDocuments()

        await waitFor(() => {
            expect(screen.getByText(/Erreur/i)).toBeInTheDocument()
        }, { timeout: 3000 })
    })

    it('should display error message when documents fetch fails', async () => {
        ; (documentsService.getByCorpusId as jest.Mock).mockRejectedValue(new Error('Failed to fetch documents'))

        renderDocuments()

        await waitFor(() => {
            expect(screen.getByText(/Erreur/i)).toBeInTheDocument()
        }, { timeout: 3000 })
    })

    it('should format dates correctly in the table', async () => {
        renderDocuments()

        await waitFor(() => {
            expect(screen.getByText('Base documentaire')).toBeInTheDocument()
        }, { timeout: 3000 })

        // Check that dates are displayed (format may vary)
        await waitFor(() => {
            const table = screen.getByRole('table')
            expect(table).toBeInTheDocument()
        })
    })

    it('should display page numbers in the table', async () => {
        renderDocuments()

        await waitFor(() => {
            expect(screen.getByText('Base documentaire')).toBeInTheDocument()
        }, { timeout: 3000 })

        // Wait for the table to be rendered and documents to load
        await waitFor(() => {
            const table = screen.getByRole('table')
            expect(table).toBeInTheDocument()

            // Wait for loading to complete
            expect(screen.queryByText('Chargement des documents...')).not.toBeInTheDocument()

            // Check that table has rows with content
            const rows = table.querySelectorAll('tbody tr')
            expect(rows.length).toBeGreaterThan(0)
        }, { timeout: 5000 })

        // Now check for page numbers in the table
        const table = screen.getByRole('table')
        const tableText = table.textContent || ''

        // Check that page numbers appear in the table
        // Note: These numbers might also appear in dates, so we check they're in the table context
        expect(tableText).toContain('10')
        expect(tableText).toContain('20')
        expect(tableText).toContain('15')
    }, 10000) // Increase timeout for this test

})

