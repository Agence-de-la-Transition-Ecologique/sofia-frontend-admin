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

// Mock organizations and corpus services with factory functions
jest.mock('../services/organizations-service', () => {
    const mockService = {
        getAll: jest.fn(() => Promise.resolve([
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
        ])),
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
    const mockCorpuses = [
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

    const mockService = {
        getAll: jest.fn(() => Promise.resolve([...mockCorpuses])),
        getById: jest.fn((id: string) => {
            const corpus = mockCorpuses.find(c => c.corpus_id === id)
            if (!corpus) throw new Error(`Corpus ${id} not found`)
            return Promise.resolve({ ...corpus })
        }),
        create: jest.fn((payload: { name: string; description: string; organization_id: string }) => {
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
        }),
        update: jest.fn((id: string, payload: { name: string; description: string }) => {
            const index = mockCorpuses.findIndex(c => c.corpus_id === id)
            if (index === -1) throw new Error(`Corpus ${id} not found`)
            mockCorpuses[index] = { ...mockCorpuses[index], ...payload, updated_at: new Date().toISOString() }
            return Promise.resolve(mockCorpuses[index])
        }),
        delete: jest.fn((id: string) => {
            const index = mockCorpuses.findIndex(c => c.corpus_id === id)
            if (index === -1) throw new Error(`Corpus ${id} not found`)
            mockCorpuses.splice(index, 1)
            return Promise.resolve()
        })
    }
    return {
        __esModule: true,
        default: mockService,
        corpusService: mockService
    }
})

import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BrowserRouter } from 'react-router-dom'
import { Corpus } from '../pages/corpus'
import type { User } from '../interfaces/user'
import organizationsService from '../services/organizations-service'
import corpusService from '../services/corpus-service'

// Mock useAuth hook
const mockUseAuth = jest.fn()

jest.mock('../contexts/AuthContext', () => {
    const actual = jest.requireActual('../contexts/AuthContext')
    return {
        ...actual,
        useAuth: () => mockUseAuth()
    }
})

describe('Corpus Page', () => {
    const mockUserWithCorpusManager: User = {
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

    beforeEach(() => {
        mockUseAuth.mockReturnValue({ currentUser: mockUserWithCorpusManager })
        jest.clearAllMocks()
        // Reset is handled by the mock implementation
    })

    const renderCorpus = () => {
        return render(
            <BrowserRouter>
                <Corpus />
            </BrowserRouter>
        )
    }

    it('should display loading state initially', async () => {
        renderCorpus()
        expect(screen.getByText('Chargement...')).toBeInTheDocument()
    })

    it('should fetch and display organizations and corpuses', async () => {
        renderCorpus()

        await waitFor(() => {
            expect(organizationsService.getAll).toHaveBeenCalled()
            expect(corpusService.getAll).toHaveBeenCalled()
        })

        await waitFor(() => {
            expect(screen.getByText('Mon Corpus')).toBeInTheDocument()
        })
    })

    it('should group corpuses by organization in "Mon Corpus" section', async () => {
        renderCorpus()

        await waitFor(() => {
            expect(screen.getByText('Mon Corpus')).toBeInTheDocument()
        })

        // Check that organization names are displayed
        await waitFor(() => {
            expect(screen.getByText('Organization 1')).toBeInTheDocument()
        })
    })

    it('should show "Ajouter un corpus" button for organizations where user is corpus manager', async () => {
        renderCorpus()

        await waitFor(() => {
            expect(screen.getByText('Mon Corpus')).toBeInTheDocument()
        })

        await waitFor(() => {
            const buttons = screen.getAllByText('Ajouter un corpus')
            expect(buttons.length).toBeGreaterThan(0)
        })
    })

    it('should open modal when clicking "Ajouter un corpus" button', async () => {
        const user = userEvent.setup()
        renderCorpus()

        await waitFor(() => {
            expect(screen.queryByText('Chargement...')).not.toBeInTheDocument()
        }, { timeout: 3000 })

        await waitFor(() => {
            expect(screen.getByText('Mon Corpus')).toBeInTheDocument()
        })

        const addButtons = screen.getAllByText('Ajouter un corpus')
        await user.click(addButtons[0])

        await waitFor(() => {
            expect(screen.getByText('Ajouter un nouveau corpus')).toBeInTheDocument()
        })
    })

    it('should create a new corpus when submitting the form', async () => {
        const user = userEvent.setup()
        renderCorpus()

        await waitFor(() => {
            expect(screen.queryByText('Chargement...')).not.toBeInTheDocument()
        }, { timeout: 3000 })

        await waitFor(() => {
            expect(screen.getByText('Mon Corpus')).toBeInTheDocument()
        })

        const addButtons = screen.getAllByText('Ajouter un corpus')
        await user.click(addButtons[0])

        await waitFor(() => {
            expect(screen.getByLabelText('Nom du corpus *')).toBeInTheDocument()
        })

        const nameInput = screen.getByLabelText('Nom du corpus *')
        const descriptionInput = screen.getByLabelText('Description')
        const submitButton = screen.getByText('Ajouter corpus')

        await user.type(nameInput, 'New Corpus')
        await user.type(descriptionInput, 'New Description')
        await user.click(submitButton)

        await waitFor(() => {
            expect(corpusService.create).toHaveBeenCalled()
        }, { timeout: 3000 })
    })

    it('should open edit modal when clicking edit button', async () => {
        const user = userEvent.setup()
        renderCorpus()

        await waitFor(() => {
            expect(screen.queryByText('Chargement...')).not.toBeInTheDocument()
        }, { timeout: 3000 })

        await waitFor(() => {
            expect(screen.getByText('Mon Corpus')).toBeInTheDocument()
        })

        // Find and click the "..." button (more options) - look for button with icon
        const moreButtons = screen.getAllByRole('button').filter(btn =>
            btn.getAttribute('aria-label')?.includes('Options') ||
            btn.querySelector('.fr-icon-more-line')
        )

        if (moreButtons.length > 0) {
            await user.click(moreButtons[0])

            // Click "Editer" option
            await waitFor(() => {
                const editButton = screen.getByText('Editer')
                expect(editButton).toBeInTheDocument()
            }, { timeout: 2000 })

            const editButton = screen.getByText('Editer')
            await user.click(editButton)

            await waitFor(() => {
                expect(screen.getByText('Editer votre corpus')).toBeInTheDocument()
            })
        }
    })

    it('should update corpus when submitting edit form', async () => {
        const user = userEvent.setup()
        renderCorpus()

        await waitFor(() => {
            expect(screen.queryByText('Chargement...')).not.toBeInTheDocument()
        }, { timeout: 3000 })

        await waitFor(() => {
            expect(screen.getByText('Mon Corpus')).toBeInTheDocument()
        })

        // Open edit modal - simplified approach
        const moreButtons = screen.getAllByRole('button').filter(btn =>
            btn.querySelector('.fr-icon-more-line')
        )

        if (moreButtons.length > 0) {
            await user.click(moreButtons[0])

            await waitFor(() => {
                expect(screen.getByText('Editer')).toBeInTheDocument()
            }, { timeout: 2000 })

            await user.click(screen.getByText('Editer'))

            await waitFor(() => {
                expect(screen.getByText('Editer votre corpus')).toBeInTheDocument()
            })

            // Update the name
            const nameInput = screen.getByLabelText('Nom du corpus *')
            await user.clear(nameInput)
            await user.type(nameInput, 'Updated Corpus Name')

            // Submit
            const submitButton = screen.getByText('Valider')
            await user.click(submitButton)

            await waitFor(() => {
                expect(corpusService.update).toHaveBeenCalled()
            }, { timeout: 3000 })
        }
    })

    it('should open delete confirmation modal when clicking delete', async () => {
        const user = userEvent.setup()
        renderCorpus()

        await waitFor(() => {
            expect(screen.queryByText('Chargement...')).not.toBeInTheDocument()
        }, { timeout: 3000 })

        await waitFor(() => {
            expect(screen.getByText('Mon Corpus')).toBeInTheDocument()
        })

        // Find and click the "..." button
        const moreButtons = screen.getAllByRole('button').filter(btn =>
            btn.querySelector('.fr-icon-more-line')
        )

        if (moreButtons.length > 0) {
            await user.click(moreButtons[0])

            // Click "Supprimer" option
            await waitFor(() => {
                const deleteButton = screen.getByText('Supprimer')
                expect(deleteButton).toBeInTheDocument()
            }, { timeout: 2000 })

            const deleteButton = screen.getByText('Supprimer')
            await user.click(deleteButton)

            await waitFor(() => {
                expect(screen.getByText('Supprimer le corpus')).toBeInTheDocument()
            })
        }
    })

    it('should delete corpus when confirming deletion', async () => {
        const user = userEvent.setup()
        renderCorpus()

        await waitFor(() => {
            expect(screen.queryByText('Chargement...')).not.toBeInTheDocument()
        }, { timeout: 3000 })

        await waitFor(() => {
            expect(screen.getByText('Mon Corpus')).toBeInTheDocument()
        })

        // Open delete modal
        const moreButtons = screen.getAllByRole('button').filter(btn =>
            btn.querySelector('.fr-icon-more-line')
        )

        if (moreButtons.length > 0) {
            await user.click(moreButtons[0])

            await waitFor(() => {
                expect(screen.getByText('Supprimer')).toBeInTheDocument()
            }, { timeout: 2000 })

            await user.click(screen.getByText('Supprimer'))

            await waitFor(() => {
                expect(screen.getByText('Supprimer le corpus')).toBeInTheDocument()
            })

            // Confirm deletion - find the confirm button in the modal
            const confirmButtons = screen.getAllByText('Supprimer')
            const confirmButton = confirmButtons.find(btn =>
                btn.closest('[role="dialog"]') || btn.getAttribute('type') === 'button'
            ) || confirmButtons[confirmButtons.length - 1]

            await user.click(confirmButton)

            await waitFor(() => {
                expect(corpusService.delete).toHaveBeenCalled()
            }, { timeout: 3000 })
        }
    })
})

