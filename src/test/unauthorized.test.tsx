import { render, screen } from '@testing-library/react'
import { Unauthorized } from '../pages/unauthorized'

describe('Unauthorized Page', () => {
    it('should render unauthorized message', () => {
        render(<Unauthorized />)

        expect(screen.getByText('Accès non autorisé')).toBeInTheDocument()
        expect(screen.getByText(/Vous n'êtes pas autorisé à accéder à cette application/)).toBeInTheDocument()
    })

    it('should display error alert with correct title', () => {
        render(<Unauthorized />)

        expect(screen.getByText('Accès non autorisé')).toBeInTheDocument()
    })
})

